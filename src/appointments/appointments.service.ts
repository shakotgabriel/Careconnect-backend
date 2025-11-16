import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, Appointment, AppointmentStatus } from '@prisma/client';
import {
  CreateAppointmentDto,
  UpdateAppointmentDto,
  AppointmentQueryDto,
} from './dtos/appointments.dto';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------- Create Appointment ----------------
  async createAppointment(
    createDto: CreateAppointmentDto,
  ): Promise<Appointment> {
    // Validate the date
    if (!createDto.date) {
      throw new BadRequestException('Appointment date is required');
    }

    const appointmentDate = new Date(createDto.date);
    const now = new Date();

    // Check if the date is valid
    if (isNaN(appointmentDate.getTime())) {
      throw new BadRequestException(
        'Invalid date format. Please use ISO 8601 format (e.g., "2025-11-14T10:30:00")',
      );
    }

    // Ensure the date is in the future
    if (appointmentDate <= now) {
      throw new BadRequestException('Appointment date must be in the future');
    }

    // Check for existing appointments at the same time
    const existingAppointment = await this.prisma.appointment.findFirst({
      where: {
        doctorId: createDto.doctorId,
        date: {
          gte: new Date(appointmentDate.getTime() - 30 * 60000), // 30 minutes before
          lte: new Date(appointmentDate.getTime() + 30 * 60000), // 30 minutes after
        },
        status: {
          in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
        },
      },
    });

    if (existingAppointment) {
      throw new ConflictException(
        'Doctor already has an appointment at this time',
      );
    }

    // Check if doctor exists and is active
    const doctor = await this.prisma.doctor.findFirst({
      where: {
        id: createDto.doctorId,
        user: {
          status: 'ACTIVE',
        },
      },
      include: { user: true },
    });
    if (!doctor) throw new NotFoundException('Active doctor not found');

    // Check if patient exists and belongs to the same hospital
    const patient = await this.prisma.patient.findUnique({
      where: { id: createDto.patientId },
      include: { hospital: true },
    });
    if (!patient) throw new NotFoundException('Patient not found');

    // Check if receptionist exists and belongs to the same hospital
    if (createDto.receptionistId) {
      const receptionist = await this.prisma.receptionist.findUnique({
        where: {
          id: createDto.receptionistId,
          hospitalId: patient.hospitalId,
        },
      });
      if (!receptionist) {
        throw new BadRequestException(
          'Receptionist not found in the same hospital',
        );
      }
    }

    // Create appointment with transaction
    return this.prisma.$transaction(async (prisma) => {
      const appointment = await prisma.appointment.create({
        data: {
          date: appointmentDate,
          reason: createDto.reason,
          notes: createDto.notes,
          doctor: { connect: { id: createDto.doctorId } },
          patient: { connect: { id: createDto.patientId } },
          receptionist: createDto.receptionistId
            ? { connect: { id: createDto.receptionistId } }
            : undefined,
        },
        include: {
          doctor: { include: { user: true } },
          patient: true,
          receptionist: { include: { user: true } },
        },
      });

      // You could add notification logic here
      // await this.notificationService.sendAppointmentConfirmation(appointment);

      return appointment;
    });
  }

  // ---------------- Get All Appointments with Pagination ----------------
  async getAllAppointments({
    doctorId,
    patientId,
    receptionistId,
    status,
    startDate,
    endDate,
    page = 1,
    limit = 10,
    sortBy = 'date',
    sortOrder = 'asc',
  }: AppointmentQueryDto) {
    const skip = (page - 1) * limit;
    const where: Prisma.AppointmentWhereInput = {};

    // Apply filters
    if (doctorId) where.doctorId = doctorId;
    if (patientId) where.patientId = patientId;
    if (receptionistId) where.receptionistId = receptionistId;
    if (status) where.status = status;

    // Apply date range filter
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    // Build orderBy
    const orderBy: Prisma.AppointmentOrderByWithRelationInput = {};
    if (['date', 'createdAt', 'updatedAt'].includes(sortBy)) {
      orderBy[sortBy] = sortOrder;
    }

    // Get total count for pagination
    const total = await this.prisma.appointment.count({ where });

    // Get paginated results
    const appointments = await this.prisma.appointment.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        doctor: { include: { user: true } },
        patient: true,
        receptionist: { include: { user: true } },
        billing: true,
        prescription: true,
      },
    });

    return {
      data: appointments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // ---------------- Get Single Appointment ----------------
  async getAppointmentById(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        doctor: { include: { user: true } },
        patient: true,
        receptionist: { include: { user: true } },
        billing: true,
        prescription: true,
      },
    });

    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  // ---------------- Update Appointment ----------------
  async updateAppointment(id: string, updateDto: UpdateAppointmentDto) {
    // Check if appointment exists
    const existingAppointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: { patient: true },
    });

    if (!existingAppointment) {
      throw new NotFoundException('Appointment not found');
    }

    // Validate date if being updated
    if (updateDto.date) {
      const newDate = new Date(updateDto.date);
      const now = new Date();

      if (newDate <= now) {
        throw new BadRequestException(
          'Cannot update appointment to a past date',
        );
      }

      // Check for scheduling conflicts (exclude current appointment)
      const conflictingAppointment = await this.prisma.appointment.findFirst({
        where: {
          doctorId: updateDto.doctorId || existingAppointment.doctorId,
          date: {
            gte: new Date(newDate.getTime() - 30 * 60000), // 30 minutes before
            lte: new Date(newDate.getTime() + 30 * 60000), // 30 minutes after
          },
          id: { not: id },
          status: {
            in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
          },
        },
      });

      if (conflictingAppointment) {
        throw new ConflictException(
          'Doctor already has an appointment at this time',
        );
      }
    }

    // Validate related entities if being updated
    if (updateDto.doctorId) {
      const doctor = await this.prisma.doctor.findUnique({
        where: { id: updateDto.doctorId },
      });
      if (!doctor) throw new NotFoundException('Doctor not found');
    }

    if (updateDto.patientId) {
      const patient = await this.prisma.patient.findUnique({
        where: { id: updateDto.patientId },
      });
      if (!patient) throw new NotFoundException('Patient not found');
    }

    if (updateDto.receptionistId !== undefined) {
      // If receptionistId is explicitly set to null, it will unset the receptionist
      if (updateDto.receptionistId) {
        const receptionist = await this.prisma.receptionist.findUnique({
          where: { id: updateDto.receptionistId },
        });
        if (!receptionist)
          throw new NotFoundException('Receptionist not found');
      }
    }

    // Prepare update data
    const updateData: Prisma.AppointmentUpdateInput = {
      ...(updateDto.date && { date: new Date(updateDto.date) }),
      ...(updateDto.reason !== undefined && { reason: updateDto.reason }),
      ...(updateDto.notes !== undefined && { notes: updateDto.notes }),
      ...(updateDto.status !== undefined && { status: updateDto.status }),
      ...(updateDto.doctorId && {
        doctor: { connect: { id: updateDto.doctorId } },
      }),
      ...(updateDto.patientId && {
        patient: { connect: { id: updateDto.patientId } },
      }),
      ...(updateDto.receptionistId !== undefined && {
        receptionist: updateDto.receptionistId
          ? { connect: { id: updateDto.receptionistId } }
          : { disconnect: true },
      }),
    };

    return this.prisma.appointment.update({
      where: { id },
      data: updateData,
      include: {
        doctor: { include: { user: true } },
        patient: true,
        receptionist: { include: { user: true } },
        billing: true,
        prescription: true,
      },
    });
  }

  // ---------------- Delete Appointment ----------------
  async deleteAppointment(id: string) {
    // Check if appointment exists
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        billing: true,
        prescription: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    // Prevent deletion if there are associated records
    if (appointment.billing || appointment.prescription) {
      throw new ConflictException(
        'Cannot delete appointment with associated billing or prescription records',
      );
    }

    // Use transaction to ensure data consistency
    return this.prisma.$transaction(async (prisma) => {
      // You might want to add logging or notifications here

      return prisma.appointment.delete({
        where: { id },
      });
    });
  }

  // ---------------- Helper Methods ----------------
  async getAppointmentWithDetails(id: string) {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        doctor: { include: { user: true } },
        patient: true,
        receptionist: { include: { user: true } },
        billing: true,
        prescription: {
          include: {
            items: true,
            doctor: { include: { user: true } },
            pharmacist: { include: { user: true } },
          },
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException('Appointment not found');
    }

    return appointment;
  }
}
