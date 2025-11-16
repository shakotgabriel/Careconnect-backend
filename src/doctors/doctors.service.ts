import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, UserStatus } from '@prisma/client';
import { z } from 'zod';
import {
  createDoctorSchema,
  updateDoctorSchema,
  listDoctorsQuerySchema,
} from './dtos/doctor.dto';

@Injectable()
export class DoctorsService {
  constructor(private prisma: PrismaService) {}

  async create(data: z.infer<typeof createDoctorSchema>) {
    try {
      return await this.prisma.doctor.create({
        data,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException('Doctor with this user already exists');
      }
      throw error;
    }
  }

  async findAll(query: z.infer<typeof listDoctorsQuerySchema>) {
    const { hospitalId, search, page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.DoctorWhereInput = {
      user: { status: UserStatus.ACTIVE }, // Only show active doctors
    };

    if (hospitalId) where.hospitalId = hospitalId;
    if (search) {
      where.OR = [
        { specialization: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.doctor.count({ where }),
      this.prisma.doctor.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: true, hospital: true },
      }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: { user: true, hospital: true },
    });

    if (!doctor || doctor.user.status === UserStatus.INACTIVE) {
      throw new NotFoundException(`Doctor with ID ${id} not found`);
    }

    return doctor;
  }

  async update(id: string, data: z.infer<typeof updateDoctorSchema>) {
    await this.findOne(id);
    return this.prisma.doctor.update({ where: { id }, data });
  }

  async deactivate(id: string) {
    const doctor = await this.findOne(id);

    return this.prisma.user.update({
      where: { id: doctor.userId },
      data: { status: UserStatus.INACTIVE },
    });
  }

  async reactivate(id: string) {
    const doctor = await this.prisma.doctor.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!doctor) {
      throw new NotFoundException(`Doctor with ID ${id} not found`);
    }

    if (doctor.user.status === UserStatus.ACTIVE) {
      throw new BadRequestException('Doctor is already active');
    }

    return this.prisma.user.update({
      where: { id: doctor.userId },
      data: { status: UserStatus.ACTIVE },
    });
  }
}
