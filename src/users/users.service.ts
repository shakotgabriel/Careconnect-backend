import {
  Injectable,
  ForbiddenException,
  NotFoundException,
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
    if (creator.role === 'SUPER_ADMIN') {
      if (
        !data.roles.includes('HOSPITAL_ADMIN') ||
        data.roles.some((r) => r !== 'HOSPITAL_ADMIN')
      ) {
        throw new ForbiddenException(
          'SUPER_ADMIN can only create HOSPITAL_ADMIN',
        );
      }
    }

    if (creator.role === 'HOSPITAL_ADMIN') {
      const allowedRoles = ['DOCTOR', 'RECEPTIONIST', 'PHARMACIST'];
      if (!data.roles.every((r) => allowedRoles.includes(r))) {
        throw new ForbiddenException(
          'HOSPITAL_ADMIN can only create staff roles',
        );
      }

      data.hospitalId = creator.hospitalId;
      if (!data.hospitalId)
        throw new ForbiddenException('Hospital not found for admin');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const newUser = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: data.roles[0],
        hospitalId: data.hospitalId ?? undefined,
      },
    });

    for (const role of data.roles) {
      switch (role) {
        case 'DOCTOR':
          await prisma.doctor.create({
            data: { userId: newUser.id, hospitalId: newUser.hospitalId! },
          });
          break;
        case 'RECEPTIONIST':
          await prisma.receptionist.create({
            data: { userId: newUser.id, hospitalId: newUser.hospitalId! },
          });
          break;
        case 'PHARMACIST':
          await prisma.pharmacist.create({
            data: { userId: newUser.id, hospitalId: newUser.hospitalId! },
          });
          break;
      }
    }

    return newUser;
  }

  async getAllUsers() {
    return prisma.user.findMany();
  }

  async getUserById(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async getHospitalAdmins(superAdmin: User) {
    if (superAdmin.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only SUPER_ADMIN can view hospital admins');
    }

    return prisma.user.findMany({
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

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) throw new NotFoundException('User not found');
    if (user.role !== 'HOSPITAL_ADMIN') {
      throw new ForbiddenException('Can only change status of hospital admins');
    }

    return prisma.user.update({
      where: { id: userId },
      data: { status },
    });
  }

  async addRoles(userId: string, roles: Role[]) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // Create role-specific records if they don't exist
    for (const role of roles) {
      switch (role) {
        case 'DOCTOR':
          await prisma.doctor.upsert({
            where: { userId },
            update: {},
            create: { userId, hospitalId: user.hospitalId! },
          });
          break;
        case 'RECEPTIONIST':
          await prisma.receptionist.upsert({
            where: { userId },
            update: {},
            create: { userId, hospitalId: user.hospitalId! },
          });
          break;
        case 'PHARMACIST':
          await prisma.pharmacist.upsert({
            where: { userId },
            update: {},
            create: { userId, hospitalId: user.hospitalId! },
          });
          break;
      }
    }

    return prisma.user.update({
      where: { id: userId },
      data: { role: roles[0] },
    });
  }
}
