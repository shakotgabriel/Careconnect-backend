import { z } from 'zod';

export const createDoctorSchema = z.object({
  userId: z.string().nonempty({ message: 'User ID is required' }),
  hospitalId: z.string().nonempty({ message: 'Hospital ID is required' }),
  specialization: z.string().optional(),
});

export const updateDoctorSchema = z.object({
  specialization: z.string().optional(),
  hospitalId: z.string().optional(),
});

export const listDoctorsQuerySchema = z.object({
  hospitalId: z.string().optional(),
  search: z.string().optional(),
  page: z.preprocess(
    (val) => Number(val),
    z.number().int().positive().default(1),
  ),
  limit: z.preprocess(
    (val) => Number(val),
    z.number().int().positive().default(10),
  ),
});
