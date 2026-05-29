import { z } from "zod";

/**
 * Zod validation schema for syncing user metadata from Clerk into the PostgreSQL database.
 */
export const staffSyncSchema = z.object({
  clerkUserId: z.string().min(1, "Clerk User ID is required"),
  fullName: z.string().default(""),
  email: z.string().email("Invalid email address").nullable().optional(),
  role: z.enum(["admin", "doctor", "receptionist"]).default("receptionist"),
});

export type StaffSyncInput = z.infer<typeof staffSyncSchema>;

/**
 * Zod validation schema for new patient demographics intake.
 * Aligns with the PRD requirements and the India DPDP Act 2023 consent mandate.
 */
export const patientInsertSchema = z.object({
  fullName: z.string().min(1, "Full name is required").max(100, "Name is too long"),
  phone: z.string()
    .regex(/^\+?[0-9\s\-()]{10,20}$/, "Invalid phone format (must be 10-20 digits)")
    .or(z.string().length(0))
    .nullable()
    .optional(),
  sex: z.enum(["male", "female", "other"]).nullable().optional(),
  dateOfBirth: z.string().or(z.string().length(0)).nullable().optional(),
  ageYears: z.number().int().min(0, "Age cannot be negative").max(125, "Age is too large").nullable().optional(),
  address: z.string().max(300, "Address is too long").nullable().optional(),
  guardianName: z.string().max(100, "Guardian name is too long").nullable().optional(),
  emergencyContact: z.string().max(100, "Emergency contact details are too long").nullable().optional(),
  bloodGroup: z.string().max(10, "Blood group is too long").nullable().optional(),
  allergies: z.string().max(500, "Allergies description is too long").nullable().optional(),
  adminNotes: z.string().max(500, "Internal notes are too long").nullable().optional(),
  consentChecked: z.boolean().refine(v => v === true, {
    message: "Patient consent is mandatory under the DPDP Act 2023",
  }),
});

export type PatientInsertInput = z.infer<typeof patientInsertSchema>;

export const patientUpdateSchema = patientInsertSchema.omit({ consentChecked: true });
export type PatientUpdateInput = z.infer<typeof patientUpdateSchema>;

/**
 * Zod validation schema for individual prescription item additions.
 */
export const prescriptionItemInsertSchema = z.object({
  drugName: z.string().min(1, "Drug name is required").max(100, "Drug name is too long"),
  dosage: z.string().max(50, "Dosage is too long").nullable().optional(),
  frequency: z.string().max(50, "Frequency is too long").nullable().optional(),
  duration: z.string().max(50, "Duration is too long").nullable().optional(),
  instructions: z.string().max(200, "Instructions are too long").nullable().optional(),
});

/**
 * Zod validation schema for complete clinical encounters (visits + prescriptions).
 */
export const visitInsertSchema = z.object({
  chiefComplaint: z.string().max(500, "Chief complaint is too long").nullable().optional(),
  earFindings: z.string().max(1000, "Ear findings description is too long").nullable().optional(),
  noseFindings: z.string().max(1000, "Nose findings description is too long").nullable().optional(),
  throatFindings: z.string().max(1000, "Throat findings description is too long").nullable().optional(),
  otherFindings: z.string().max(1000, "Other observations are too long").nullable().optional(),
  diagnosis: z.string().max(300, "Diagnosis description is too long").nullable().optional(),
  procedureDone: z.string().max(200, "Procedure details are too long").nullable().optional(),
  advice: z.string().max(1000, "Advice description is too long").nullable().optional(),
  followUpDate: z.string().or(z.string().length(0)).nullable().optional(),
  prescriptionNotes: z.string().max(500, "Prescription notes are too long").nullable().optional(),
  medicines: z.array(prescriptionItemInsertSchema).optional(),
});

export type VisitInsertInput = z.infer<typeof visitInsertSchema>;



