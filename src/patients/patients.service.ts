import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePatientDto,
  UpdatePatientDto,
  PatientResponseDto,
  ListPatientsQueryDto,
} from './dtos/patient.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class PatientsService {
  constructor(private prisma: PrismaService) {}

  async create(
    createPatientDto: CreatePatientDto,
  ): Promise<PatientResponseDto> {
    try {
      return await this.prisma.patient.create({
        data: createPatientDto,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new BadRequestException(
            'Patient with this contact already exists',
          );
        }
        if (error.code === 'P2003') {
          throw new BadRequestException('Invalid hospital or receptionist ID');
        }
      }
      throw error;
    }
  }

  async findAll({
    hospitalId,
    search,
    page = 1,
    limit = 10,
  }: ListPatientsQueryDto): Promise<{
    data: PatientResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * limit;
    const where: Prisma.PatientWhereInput = { deletedAt: null };

    if (hospitalId) where.hospitalId = hospitalId;

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { contact: { contains: search } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient || patient.deletedAt) {
      throw new NotFoundException(`Patient with ID ${id} not found`);
    }

    return patient;
  }

  async update(
    id: string,
    updatePatientDto: UpdatePatientDto,
  ): Promise<PatientResponseDto> {
    await this.findOne(id);

    try {
      return await this.prisma.patient.update({
        where: { id },
        data: updatePatientDto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException(
          'Patient with this contact already exists',
        );
      }
      throw error;
    }
  }

  async softDelete(id: string): Promise<PatientResponseDto> {
    await this.findOne(id);

    return this.prisma.patient.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({ where: { id } });
    if (!patient || !patient.deletedAt) {
      throw new BadRequestException('Patient not found or not deleted');
    }

    return this.prisma.patient.update({
      where: { id },
      data: { deletedAt: null },
    });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);

    await this.prisma.patient.delete({
      where: { id },
    });
  }
}
