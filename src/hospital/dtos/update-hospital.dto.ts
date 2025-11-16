import { z } from 'zod';
import { createHospitalSchema } from './create-hospital.dto';

export const updateHospitalSchema = createHospitalSchema.partial();
export type UpdateHospitalDto = z.infer<typeof updateHospitalSchema>;
