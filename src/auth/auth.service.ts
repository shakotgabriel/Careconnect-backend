import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { Role, UserStatus, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async loginUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    if (user.status === UserStatus.INACTIVE)
      throw new UnauthorizedException('Your account is inactive');

    if (user.hospitalId && user.role !== Role.HOSPITAL_ADMIN) {
      const admin = await this.prisma.user.findFirst({
        where: { hospitalId: user.hospitalId, role: Role.HOSPITAL_ADMIN },
      });
      if (admin && admin.status === UserStatus.INACTIVE) {
        throw new UnauthorizedException(
          'Your hospital admin account is inactive',
        );
      }
    }

    const token = this.jwtService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { message: 'Login successful', token };
  }

  logout() {
    return { message: 'Logged out successfully' };
  }

  private async findUser(id?: string, email?: string): Promise<User> {
    if (!id && !email) throw new ForbiddenException('Provide userId or email');

    const where = id ? { id } : { email };
    const user = await this.prisma.user.findUnique({ where });
    if (!user) throw new NotFoundException('User not found');

    return user;
  }

  async activateAdmin(userId?: string, email?: string) {
    const admin = await this.findUser(userId, email);

    if (admin.role !== Role.HOSPITAL_ADMIN)
      throw new ForbiddenException('User is not a hospital admin');

    return this.prisma.user.update({
      where: { id: admin.id },
      data: { status: UserStatus.ACTIVE },
    });
  }

  async deactivateAdmin(userId?: string, email?: string) {
    const admin = await this.findUser(userId, email);

    if (admin.role !== Role.HOSPITAL_ADMIN)
      throw new ForbiddenException('User is not a hospital admin');

    const updatedAdmin = await this.prisma.user.update({
      where: { id: admin.id },
      data: { status: UserStatus.INACTIVE },
    });

    await this.prisma.user.updateMany({
      where: {
        hospitalId: admin.hospitalId,
        role: { in: [Role.DOCTOR, Role.PHARMACIST, Role.RECEPTIONIST] },
      },
      data: { status: UserStatus.INACTIVE },
    });

    return {
      message: 'Admin and all staff are now inactive',
      admin: updatedAdmin,
    };
  }
  async activateStaff(
    adminId: string,
    staffId?: string,
    email?: string,
  ): Promise<User> {
    const admin = await this.findUser(adminId);

    if (admin.role !== Role.HOSPITAL_ADMIN)
      throw new ForbiddenException('Only hospital admins can activate staff');

    if (admin.status === UserStatus.INACTIVE)
      throw new ForbiddenException('Inactive admins cannot modify staff');

    const staff = await this.findUser(staffId, email);

    if (!staff.hospitalId)
      throw new ForbiddenException('This user is not staff');

    if (staff.hospitalId !== admin.hospitalId)
      throw new ForbiddenException(
        'You cannot modify staff from another hospital',
      );

    return this.prisma.user.update({
      where: { id: staff.id },
      data: { status: UserStatus.ACTIVE },
    });
  }

  async deactivateStaff(
    adminId: string,
    staffId?: string,
    email?: string,
  ): Promise<User> {
    const admin = await this.findUser(adminId);

    if (admin.role !== Role.HOSPITAL_ADMIN)
      throw new ForbiddenException('Only hospital admins can deactivate staff');

    if (admin.status === UserStatus.INACTIVE)
      throw new ForbiddenException('Inactive admins cannot modify staff');

    const staff = await this.findUser(staffId, email);

    if (!staff.hospitalId)
      throw new ForbiddenException('This user is not staff');

    if (staff.hospitalId !== admin.hospitalId)
      throw new ForbiddenException(
        'You cannot modify staff from another hospital',
      );

    return this.prisma.user.update({
      where: { id: staff.id },
      data: { status: UserStatus.INACTIVE },
    });
  }
}
