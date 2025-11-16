import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class PharmacyService {
  constructor(private prisma: PrismaService) {}

  async createItem(data: Prisma.PharmacyItemCreateInput) {
    try {
      return await this.prisma.pharmacyItem.create({ data });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException(
          'Pharmacy item with same name already exists.',
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException('Invalid pharmacist ID');
      }
      throw error;
    }
  }

  async listItems(pharmacistId?: string, hospitalId?: string) {
    const where: Prisma.PharmacyItemWhereInput = {};

    if (pharmacistId) {
      where.pharmacistId = pharmacistId;
    }

    if (hospitalId) {
      where.pharmacist = { hospitalId };
    }

    return this.prisma.pharmacyItem.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        pharmacist: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
      },
    });
  }

  async findItem(id: string) {
    const item = await this.prisma.pharmacyItem.findUnique({
      where: { id },
      include: {
        pharmacist: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
      },
    });
    if (!item) {
      throw new NotFoundException(`Pharmacy item with ID ${id} not found`);
    }
    return item;
  }

  async updateItem(id: string, data: Prisma.PharmacyItemUpdateInput) {
    await this.findItem(id);
    try {
      return await this.prisma.pharmacyItem.update({ where: { id }, data });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException(
          'Pharmacy item with same name already exists.',
        );
      }
      throw error;
    }
  }

  async deleteItem(id: string) {
    await this.findItem(id);
    return this.prisma.pharmacyItem.delete({ where: { id } });
  }

  async updateStock(id: string, quantity: number) {
    const item = await this.findItem(id);

    if (item.quantity + quantity < 0) {
      throw new BadRequestException(
        `Insufficient stock. Available: ${item.quantity}, Requested: ${Math.abs(quantity)}`,
      );
    }

    return this.prisma.pharmacyItem.update({
      where: { id },
      data: { quantity: { increment: quantity } },
    });
  }

  async getLowStockItems(threshold: number = 10, hospitalId?: string) {
    const where: Prisma.PharmacyItemWhereInput = {
      quantity: { lte: threshold },
    };

    if (hospitalId) {
      where.pharmacist = { hospitalId };
    }

    return this.prisma.pharmacyItem.findMany({
      where,
      orderBy: { quantity: 'asc' },
      include: {
        pharmacist: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
      },
    });
  }

  async createPrescription(data: Prisma.PrescriptionCreateInput) {
    try {
      return await this.prisma.prescription.create({
        data,
        include: {
          appointment: true,
          patient: true,
          doctor: { include: { user: true } },
          items: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new BadRequestException(
          'Invalid appointment, patient, doctor, or pharmacist ID',
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException(
          'Prescription for this appointment already exists',
        );
      }
      throw error;
    }
  }

  async listPrescriptions(filters?: {
    pharmacistId?: string;
    patientId?: string;
    doctorId?: string;
    hospitalId?: string;
  }) {
    const where: Prisma.PrescriptionWhereInput = {};

    if (filters?.pharmacistId) {
      where.pharmacistId = filters.pharmacistId;
    }
    if (filters?.patientId) {
      where.patientId = filters.patientId;
    }
    if (filters?.doctorId) {
      where.doctorId = filters.doctorId;
    }
    if (filters?.hospitalId) {
      where.patient = { hospitalId: filters.hospitalId };
    }

    return this.prisma.prescription.findMany({
      where,
      orderBy: { issuedDate: 'desc' },
      include: {
        appointment: true,
        patient: { select: { fullName: true, contact: true } },
        doctor: { include: { user: { select: { name: true } } } },
        pharmacist: { include: { user: { select: { name: true } } } },
        items: true,
      },
    });
  }

  async findPrescription(id: string) {
    const prescription = await this.prisma.prescription.findUnique({
      where: { id },
      include: {
        appointment: true,
        patient: true,
        doctor: { include: { user: true } },
        pharmacist: { include: { user: true } },
        items: true,
      },
    });
    if (!prescription) {
      throw new NotFoundException(`Prescription ${id} not found`);
    }
    return prescription;
  }

  async updatePrescription(id: string, data: Prisma.PrescriptionUpdateInput) {
    await this.findPrescription(id);
    return this.prisma.prescription.update({
      where: { id },
      data,
      include: {
        appointment: true,
        patient: true,
        doctor: { include: { user: true } },
        pharmacist: { include: { user: true } },
        items: true,
      },
    });
  }

  async dispensePrescription(id: string, pharmacistId: string) {
    const prescription = await this.findPrescription(id);

    if (prescription.pharmacistId) {
      throw new BadRequestException('Prescription already dispensed');
    }

    return this.prisma.prescription.update({
      where: { id },
      data: { pharmacistId },
      include: {
        appointment: true,
        patient: true,
        items: true,
      },
    });
  }

  async deletePrescription(id: string) {
    await this.findPrescription(id);
    return this.prisma.prescription.delete({ where: { id } });
  }
}
