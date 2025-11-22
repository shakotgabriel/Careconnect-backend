import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaClient, Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

@Injectable()
export class UsersService {
  async createUser(
    creator: User,
    data: {
      name: string;
      email: string;
      password: string;
      roles: Role[];
      hospitalId?: string | null;
    },
  ): Promise<User> {
    // SUPER_ADMIN can only create HOSPITAL_ADMIN
    if (
      creator.role === 'SUPER_ADMIN' &&
      !data.roles.every((r) => r === 'HOSPITAL_ADMIN')
    ) {
      throw new ForbiddenException(
        'SUPER_ADMIN can only create HOSPITAL_ADMIN',
      );
    }

    if (creator.role === 'HOSPITAL_ADMIN') {
      const allowedRoles = ['DOCTOR', 'RECEPTIONIST', 'PHARMACIST'];
      if (!data.roles.every((r) => allowedRoles.includes(r))) {
        throw new ForbiddenException(
          `HOSPITAL_ADMIN can only create staff with roles: ${allowedRoles.join(', ')}`,
        );
      }
      data.hospitalId = creator.hospitalId;
      if (!data.hospitalId) {
        throw new ForbiddenException(
          'Hospital admin is not associated with any hospital',
        );
      }
    } else if (data.roles.includes('HOSPITAL_ADMIN')) {
      if (!data.hospitalId) {
        throw new BadRequestException(
          'hospitalId is required when creating a HOSPITAL_ADMIN',
        );
      }
      const hospital = await prisma.hospital.findUnique({
        where: { id: data.hospitalId },
      });
      if (!hospital) {
        throw new NotFoundException(
          `Hospital with id ${data.hospitalId} not found`,
        );
      }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const roleHandlers: Record<Role, (user: User) => Promise<any>> = {
      DOCTOR: (user) =>
        prisma.doctor.create({
          data: { userId: user.id, hospitalId: user.hospitalId! },
        }),
      RECEPTIONIST: (user) =>
        prisma.receptionist.create({
          data: { userId: user.id, hospitalId: user.hospitalId! },
        }),
      PHARMACIST: (user) =>
        prisma.pharmacist.create({
          data: { userId: user.id, hospitalId: user.hospitalId! },
        }),
      HOSPITAL_ADMIN: async () => {}, // no extra table for now
      SUPER_ADMIN: async () => {},
    };

    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          password: hashedPassword,
          role: data.roles[0],
          hospitalId: data.hospitalId ?? undefined,
        },
      });

      for (const role of data.roles) {
        if (roleHandlers[role]) {
          await roleHandlers[role](user);
        }
      }

      return user;
    });

    return newUser;
  }

  async getAllUsers(skip?: number, take?: number) {
    return prisma.user.findMany({ skip, take });
  }
  async getUserById(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`User not found with id: ${id}`);
    return user;
  }

  async getHospitalAdmins(superAdmin: User, skip?: number, take?: number) {
    if (superAdmin.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only SUPER_ADMIN can view hospital admins');
    }

    return prisma.user.findMany({
      skip,
      take,
      where: { role: 'HOSPITAL_ADMIN' },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        hospitalId: true,
      },
    });
  }

  async updateUserStatus(
    superAdmin: User,
    userId: string,
    status: 'ACTIVE' | 'INACTIVE',
  ): Promise<User> {
    if (superAdmin.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only SUPER_ADMIN can change hospital admin status',
      );
    }

    const admin = await prisma.user.findUnique({ where: { id: userId } });
    if (!admin)
      throw new NotFoundException(`User not found with id: ${userId}`);
    if (admin.role !== 'HOSPITAL_ADMIN') {
      throw new ForbiddenException('Can only change status of hospital admins');
    }

    if (!admin.hospitalId)
      throw new ForbiddenException('Hospital ID not found for admin');

    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { status } }),
      prisma.user.updateMany({
        where: {
          hospitalId: admin.hospitalId,
          role: { in: ['DOCTOR', 'RECEPTIONIST', 'PHARMACIST'] },
        },
        data: { status },
      }),
    ]);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User not found with id: ${userId}`);
    return user;
  }

  async addRoles(userId: string, roles: Role[]) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException(`User not found with id: ${userId}`);
    if (!user.hospitalId && roles.some((r) => r !== 'SUPER_ADMIN')) {
      throw new ForbiddenException(
        'Cannot assign staff roles to a user without hospital',
      );
    }

    const roleHandlers: Record<Role, (user: User) => Promise<any>> = {
      DOCTOR: (user) =>
        prisma.doctor.upsert({
          where: { userId },
          update: {},
          create: { userId, hospitalId: user.hospitalId! },
        }),
      RECEPTIONIST: (user) =>
        prisma.receptionist.upsert({
          where: { userId },
          update: {},
          create: { userId, hospitalId: user.hospitalId! },
        }),
      PHARMACIST: (user) =>
        prisma.pharmacist.upsert({
          where: { userId },
          update: {},
          create: { userId, hospitalId: user.hospitalId! },
        }),
      HOSPITAL_ADMIN: async () => {},
      SUPER_ADMIN: async () => {},
    };

    for (const role of roles) {
      if (roleHandlers[role]) await roleHandlers[role](user);
    }

    return prisma.user.update({
      where: { id: userId },
      data: { role: roles[0] },
    });
  }
}
