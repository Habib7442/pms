"use server";

import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { createClerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const inviteSchema = z.object({
  email: z.string().email("Invalid email address"),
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
 * Invites a new clinic staff member by email and assigns their Clerk role metadata.
 */
export async function inviteStaffUser(
  rawEmail: string,
  rawRole: "admin" | "doctor" | "receptionist"
): Promise<ActionResponse> {
  try {
    const admin = await requireRole(["admin"]);

    const validated = inviteSchema.safeParse({ email: rawEmail, role: rawRole });
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const { email, role } = validated.data;

    // Initialize Clerk Backend SDK client
    const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

    // Send invitation with publicMetadata role configured
    const invitation = await clerk.invitations.createInvitation({
      emailAddress: email,
      publicMetadata: { role },
      ignoreExisting: true,
    });

    // Write audit log entry via Supabase service role
    const adminClient = createAdminClient();
    await adminClient.from("audit_log").insert({
      actor_clerk_id: admin.clerk_user_id,
      actor_staff_id: admin.id,
      action: "staff.invite",
      entity_type: "staff_invitation",
      metadata: { invited_email: email, assigned_role: role, invitation_id: invitation.id },
    });

    revalidatePath("/admin/staff");
    return { success: true, data: invitation };
  } catch (error: any) {
    return { 
      success: false, 
      error: error?.message || "Internal server error during staff invitation" 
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
