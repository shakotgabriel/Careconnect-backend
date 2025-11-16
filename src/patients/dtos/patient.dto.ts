import { z } from 'zod';

const patientBaseSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  dateOfBirth: z.date().nullish(),
  gender: z.string().nullish(),
  contact: z.string().nullish(),
  address: z.string().nullish(),
});

export const createPatientSchema = patientBaseSchema.extend({
  hospitalId: z.string().uuid('Invalid hospital ID format'),
  registeredById: z.string().uuid('Invalid receptionist ID').nullish(),
});

export type CreatePatientDto = z.infer<typeof createPatientSchema>;

export const updatePatientSchema = patientBaseSchema.partial();

export type UpdatePatientDto = z.infer<typeof updatePatientSchema>;

export const patientResponseSchema = patientBaseSchema.extend({
  id: z.string().uuid(),
  hospitalId: z.string().uuid(),
  registeredById: z.string().uuid().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PatientResponseDto = z.infer<typeof patientResponseSchema>;

export const listPatientsQuerySchema = z.object({
  hospitalId: z.string().uuid('Invalid hospital ID').optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type ListPatientsQueryDto = z.infer<typeof listPatientsQuerySchema>;
