import { z } from 'zod';

export const createHospitalSchema = z.object({
  name: z.string().min(1, 'Hospital name is required'),
  address: z.string(),
});

export type CreateHospitalDto = z.infer<typeof createHospitalSchema>;
