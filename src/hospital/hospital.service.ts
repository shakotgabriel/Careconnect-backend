// src/hospital/hospital.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHospitalDto } from './dtos/create-hospital.dto';
import { UpdateHospitalDto } from './dtos/update-hospital.dto';

@Injectable()
export class HospitalService {
  constructor(private prisma: PrismaService) {}

  async create(createHospitalDto: CreateHospitalDto) {
    return this.prisma.hospital.create({
      data: createHospitalDto,
    });
  }

  async findAll() {
    return this.prisma.hospital.findMany();
  }

  async findOne(id: string) {
    return this.prisma.hospital.findUnique({
      where: { id },
    });
  }

  async update(id: string, updateHospitalDto: UpdateHospitalDto) {
    return this.prisma.hospital.update({
      where: { id },
      data: updateHospitalDto,
    });
  }

  async remove(id: string) {
    return this.prisma.hospital.delete({
      where: { id },
    });
  }
}
