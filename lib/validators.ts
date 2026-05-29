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
