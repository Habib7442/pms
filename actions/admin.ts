"use server";

import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import { hashPassword } from "@/lib/password";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import crypto from "crypto";

const roleSchema = z.object({
  staffId: z.string().uuid("Invalid staff ID"),
  role: z.enum(["admin", "doctor", "receptionist"]),
});

const statusSchema = z.object({
  staffId: z.string().uuid("Invalid staff ID"),
  isActive: z.boolean(),
});

const createStaffSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  role: z.enum(["admin", "doctor", "receptionist"]),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const resetPasswordSchema = z.object({
  staffId: z.string().uuid("Invalid staff ID"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

interface ActionResponse {
  success: boolean;
  error?: string;
  data?: any;
}

/**
 * Updates a staff member's role in the local PostgreSQL database.
 */
export async function updateStaffRole(
  rawStaffId: string,
  rawRole: "admin" | "doctor" | "receptionist"
): Promise<ActionResponse> {
  try {
    const admin = await requireRole(["admin"]);

    const validated = roleSchema.safeParse({ staffId: rawStaffId, role: rawRole });
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const { staffId, role } = validated.data;

    // Prevent admin from changing their own role to avoid self-lockout
    if (staffId === admin.id) {
      return { success: false, error: "You cannot modify your own administrative role" };
    }

    // Retrieve target staff's current role and name
    const fetchRes = await query("SELECT full_name, email, role FROM public.staff WHERE id = $1", [staffId]);
    if (fetchRes.rows.length === 0) {
      return { success: false, error: "Staff member not found" };
    }

    const targetStaff = fetchRes.rows[0];
    if (targetStaff.role === role) {
      return { success: true };
    }

    // Update role in Postgres
    await query("UPDATE public.staff SET role = $1, updated_at = NOW() WHERE id = $2", [role, staffId]);

    // Write to audit log
    await writeAuditLog(
      admin.id,
      "staff.role_update",
      "staff",
      staffId,
      {
        target_name: targetStaff.full_name,
        target_email: targetStaff.email,
        old_role: targetStaff.role,
        new_role: role,
      }
    );

    revalidatePath("/admin/staff");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating staff role:", error);
    return { 
      success: false, 
      error: error?.message || "Internal server error during role update" 
    };
  }
}

/**
 * Toggles a staff member's active status.
 */
export async function toggleStaffStatus(
  rawStaffId: string,
  rawIsActive: boolean
): Promise<ActionResponse> {
  try {
    const admin = await requireRole(["admin"]);

    const validated = statusSchema.safeParse({ staffId: rawStaffId, isActive: rawIsActive });
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const { staffId, isActive } = validated.data;

    // Prevent admin from deactivating themselves
    if (staffId === admin.id) {
      return { success: false, error: "You cannot deactivate your own admin account" };
    }

    // Update is_active in Postgres
    const updateRes = await query(
      "UPDATE public.staff SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING full_name, email",
      [isActive, staffId]
    );

    if (updateRes.rows.length === 0) {
      return { success: false, error: "Staff member not found" };
    }

    const updatedStaff = updateRes.rows[0];

    // Write audit log entry
    await writeAuditLog(
      admin.id,
      isActive ? "staff.reactivate" : "staff.deactivate",
      "staff",
      staffId,
      { 
        target_name: updatedStaff.full_name, 
        target_email: updatedStaff.email,
      }
    );

    revalidatePath("/admin/staff");
    return { success: true, data: updatedStaff };
  } catch (error: any) {
    console.error("Error toggling staff status:", error);
    return { 
      success: false, 
      error: error?.message || "Internal server error during status toggle" 
    };
  }
}

/**
 * Creates a new staff member account locally.
 */
export async function createStaffUser(
  rawFullName: string,
  rawEmail: string,
  rawRole: "admin" | "doctor" | "receptionist",
  rawPassword: string
): Promise<ActionResponse> {
  try {
    const admin = await requireRole(["admin"]);

    const validated = createStaffSchema.safeParse({
      fullName: rawFullName,
      email: rawEmail,
      role: rawRole,
      password: rawPassword,
    });

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues.map(e => e.message).join(", ")
      };
    }

    const { fullName, email, role, password } = validated.data;

    // Check if email already exists
    const checkRes = await query("SELECT id FROM public.staff WHERE email = $1", [email.toLowerCase().trim()]);
    if (checkRes.rows.length > 0) {
      return { success: false, error: "A staff member with this email address already exists" };
    }

    // Hash the password
    const passwordHash = await hashPassword(password);
    const clerkUserId = `local-${crypto.randomUUID()}`;

    // Insert new staff member
    const insertRes = await query(
      `INSERT INTO public.staff (clerk_user_id, full_name, email, role, is_active, password_hash, must_change_password)
       VALUES ($1, $2, $3, $4, true, $5, false)
       RETURNING id, created_at, updated_at`,
      [clerkUserId, fullName, email.toLowerCase().trim(), role, passwordHash]
    );

    const newStaff = insertRes.rows[0];

    // Write to audit log
    await writeAuditLog(
      admin.id,
      "staff.create",
      "staff",
      newStaff.id,
      {
        email,
        full_name: fullName,
        role,
      }
    );

    revalidatePath("/admin/staff");
    return {
      success: true,
      data: {
        id: newStaff.id,
        fullName,
        email,
        role,
        createdAt: newStaff.created_at.toISOString(),
        updatedAt: newStaff.updated_at.toISOString()
      }
    };
  } catch (error: any) {
    console.error("Error creating staff user:", error);
    return {
      success: false,
      error: error?.message || "Internal server error during staff user creation"
    };
  }
}

/**
 * Resets the password for a staff member.
 */
export async function resetStaffPassword(
  rawStaffId: string,
  rawNewPassword: string
): Promise<ActionResponse> {
  try {
    const admin = await requireRole(["admin"]);

    const validated = resetPasswordSchema.safeParse({
      staffId: rawStaffId,
      newPassword: rawNewPassword,
    });

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues.map(e => e.message).join(", ")
      };
    }

    const { staffId, newPassword } = validated.data;

    // Hash the new password
    const passwordHash = await hashPassword(newPassword);

    // Update staff record
    const updateRes = await query(
      "UPDATE public.staff SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING full_name, email",
      [passwordHash, staffId]
    );

    if (updateRes.rows.length === 0) {
      return { success: false, error: "Staff member not found" };
    }

    const targetStaff = updateRes.rows[0];

    // Write to audit log
    await writeAuditLog(
      admin.id,
      "staff.password_reset",
      "staff",
      staffId,
      {
        target_name: targetStaff.full_name,
        target_email: targetStaff.email,
      }
    );

    return { success: true };
  } catch (error: any) {
    console.error("Error resetting staff password:", error);
    return {
      success: false,
      error: error?.message || "Internal server error during password reset"
    };
  }
}
