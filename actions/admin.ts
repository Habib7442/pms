"use server";

import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { createClerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const roleSchema = z.object({
  staffId: z.string().uuid("Invalid staff ID"),
  role: z.enum(["admin", "doctor", "receptionist"]),
});

const statusSchema = z.object({
  staffId: z.string().uuid("Invalid staff ID"),
  isActive: z.boolean(),
});

interface ActionResponse {
  success: boolean;
  error?: string;
  data?: any;
}

/**
 * Updates a staff member's role (admin, doctor, or receptionist) in Clerk and Supabase.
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

    const adminClient = createAdminClient();

    // Retrieve target staff's Clerk user ID and current role
    const { data: targetStaff, error: fetchError } = await adminClient
      .from("staff")
      .select("*")
      .eq("id", staffId)
      .single();

    if (fetchError || !targetStaff) {
      return { success: false, error: `Staff member not found: ${fetchError?.message || "Invalid ID"}` };
    }

    if (targetStaff.role === role) {
      return { success: true };
    }

    // Initialize Clerk Backend SDK client
    const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

    // Update role metadata in Clerk
    await clerk.users.updateUser(targetStaff.clerk_user_id, {
      publicMetadata: { role },
    });

    try {
      // Update role column in Postgres
      const { error: dbError } = await adminClient
        .from("staff")
        .update({ role })
        .eq("id", staffId);

      if (dbError) {
        throw new Error(dbError.message);
      }

      // Write role change event to the audit log (non-blocking)
      const { error: auditError } = await adminClient.from("audit_log").insert({
        actor_clerk_id: admin.clerk_user_id,
        actor_staff_id: admin.id,
        action: "staff.role_update",
        entity_type: "staff",
        entity_id: staffId,
        metadata: { 
          target_name: targetStaff.full_name, 
          target_email: targetStaff.email,
          old_role: targetStaff.role,
          new_role: role,
          target_clerk_id: targetStaff.clerk_user_id
        },
      });

      if (auditError) {
        console.error("Failed to write audit log entry:", auditError.message);
        // Continue - role update succeeded, audit failure is non-critical
      }

      revalidatePath("/admin/staff");
      return { success: true };
    } catch (dbException: any) {
      console.error("Database role update failed, rolling back Clerk publicMetadata:", dbException.message);
      
      // Rollback Clerk metadata to prevent unsynced state
      try {
        await clerk.users.updateUser(targetStaff.clerk_user_id, {
          publicMetadata: { role: targetStaff.role },
        });
      } catch (rollbackError: any) {
        console.error("Failed to rollback Clerk user role update:", rollbackError.message);
      }

      return { success: false, error: `Database save failed: ${dbException.message}` };
    }
  } catch (error: any) {
    return { 
      success: false, 
      error: error?.message || "Internal server error during role update" 
    };
  }
}

/**
 * Toggles a staff member's active status (deactivates/reactivates them).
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

    const adminClient = createAdminClient();

    // Update is_active in Postgres
    const { data: updatedStaff, error: dbError } = await adminClient
      .from("staff")
      .update({ is_active: isActive })
      .eq("id", staffId)
      .select("full_name, email, clerk_user_id")
      .single();

    if (dbError) {
      return { success: false, error: `Database error: ${dbError.message}` };
    }

    // If deactivated, we can optionally deactivate them inside Clerk as well, 
    // but blocking them in the Postgres staff mirror is already 100% secure.
    
    // Write audit log entry
    await adminClient.from("audit_log").insert({
      actor_clerk_id: admin.clerk_user_id,
      actor_staff_id: admin.id,
      action: isActive ? "staff.reactivate" : "staff.deactivate",
      entity_type: "staff",
      entity_id: staffId,
      metadata: { 
        target_name: updatedStaff.full_name, 
        target_email: updatedStaff.email,
        target_clerk_id: updatedStaff.clerk_user_id
      },
    });

    revalidatePath("/admin/staff");
    return { success: true, data: updatedStaff };
  } catch (error: any) {
    return { 
      success: false, 
      error: error?.message || "Internal server error during status toggle" 
    };
  }
}
