import { z } from 'zod';
import { AppointmentStatus } from '@prisma/client';

// Maximum length for reason field to match database constraints
const MAX_REASON_LENGTH = 1000;

// Reusable date validation
const dateSchema = z
  .string()
  .refine((value) => !isNaN(Date.parse(value)), {
    message:
      'Invalid date format. Expected ISO 8601 format (e.g., 2023-01-01T10:00:00Z)',
  })
  .transform((value) => new Date(value));

export const CreateAppointmentSchema = z.object({
  date: dateSchema.refine((date) => date > new Date(), {
    message: 'Appointment date must be in the future',
  }),

  reason: z
    .string()
    .max(
      MAX_REASON_LENGTH,
      `Reason cannot exceed ${MAX_REASON_LENGTH} characters`,
    )
    .optional(),

  doctorId: z.string().min(1, 'Doctor ID is required'),
  patientId: z.string().min(1, 'Patient ID is required'),
  receptionistId: z.string().optional(),

  // Optional notes field that exists in the Prisma schema
  notes: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional(),
});

export type CreateAppointmentDto = z.infer<typeof CreateAppointmentSchema>;

export const UpdateAppointmentSchema = z.object({
  date: dateSchema
    .refine((date) => date > new Date(), {
      message: 'Appointment date must be in the future',
    })
    .optional(),

  reason: z
    .string()
    .max(
      MAX_REASON_LENGTH,
      `Reason cannot exceed ${MAX_REASON_LENGTH} characters`,
    )
    .optional(),

  doctorId: z.string().optional(),
  patientId: z.string().optional(),
  receptionistId: z.string().nullish(), // Allow null to unset receptionist

  status: z.nativeEnum(AppointmentStatus).optional(),

  // Optional notes field that exists in the Prisma schema
  notes: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional(),
});

export type UpdateAppointmentDto = z.infer<typeof UpdateAppointmentSchema>;

export const AppointmentQuerySchema = z.object({
  // Add date range filtering
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),

  // Existing filters
  doctorId: z.string().optional(),
  patientId: z.string().optional(),
  receptionistId: z.string().optional(),
  status: z.nativeEnum(AppointmentStatus).optional(),

  // Pagination
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(10),

  // Sorting
  sortBy: z.enum(['date', 'createdAt', 'updatedAt']).default('date'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export type AppointmentQueryDto = z.infer<typeof AppointmentQuerySchema>;
