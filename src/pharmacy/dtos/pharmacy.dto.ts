import { z } from 'zod';

// ---------------- Pharmacy Item ----------------
export const createPharmacyItemSchema = z.object({
  name: z.string().nonempty({ message: 'Item name is required' }),
  category: z.string().optional(),
  quantity: z
    .number()
    .int()
    .nonnegative({ message: 'Quantity must be 0 or more' }),
  price: z.number().nonnegative({ message: 'Price must be 0 or more' }),
  pharmacistId: z.string().nonempty({ message: 'Pharmacist ID is required' }),
});

export const updatePharmacyItemSchema = z.object({
  name: z.string().optional(),
  category: z.string().optional(),
  quantity: z.number().int().optional(),
  price: z.number().optional(),
  pharmacistId: z.string().optional(),
});

export const updateStockSchema = z.object({
  quantity: z.preprocess(
    (val) => Number(val),
    z
      .number()
      .int()
      .refine((val) => val !== 0, {
        message: 'Quantity cannot be zero',
      }),
  ),
});

// ---------------- Prescription Item ----------------
export const createPrescriptionItemSchema = z.object({
  medicineName: z.string().nonempty({ message: 'Medicine name is required' }),
  dosage: z.string().nonempty({ message: 'Dosage is required' }),
  duration: z.string().nonempty({ message: 'Duration is required' }),
});

export const updatePrescriptionItemSchema = z.object({
  medicineName: z.string().optional(),
  dosage: z.string().optional(),
  duration: z.string().optional(),
});

// ---------------- Prescription ----------------
export const createPrescriptionSchema = z.object({
  appointmentId: z.string().nonempty({ message: 'Appointment ID is required' }),
  patientId: z.string().nonempty({ message: 'Patient ID is required' }),
  doctorId: z.string().nonempty({ message: 'Doctor ID is required' }),
  pharmacistId: z.string().optional(),
  notes: z.string().optional(),
  items: z
    .array(createPrescriptionItemSchema)
    .nonempty({ message: 'Prescription must include at least one item' }),
});

export const updatePrescriptionSchema = z.object({
  pharmacistId: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(updatePrescriptionItemSchema).optional(),
});

export const listPrescriptionsQuerySchema = z.object({
  pharmacistId: z.string().optional(),
  patientId: z.string().optional(),
  doctorId: z.string().optional(),
  hospitalId: z.string().optional(),
  page: z.preprocess(
    (val) => Number(val),
    z.number().int().positive().default(1),
  ),
  limit: z.preprocess(
    (val) => Number(val),
    z.number().int().positive().default(10),
  ),
});
