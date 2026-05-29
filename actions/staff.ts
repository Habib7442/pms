"use server";

import { currentUser, createClerkClient } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { staffSyncSchema } from "@/lib/validators";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";

interface SyncResult {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Synchronizes the currently authenticated Clerk user into the PostgreSQL database.
 * This runs on page load and updates their metadata, email, and role inside the staff table.
 */
export async function syncStaff(): Promise<SyncResult> {
  try {
    const user = await currentUser();
    
    if (!user) {
      return { success: false, error: "Not authenticated" };
    }

    const email = user.emailAddresses[0]?.emailAddress ?? null;
    const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "Clinic Staff";

    const adminClient = createAdminClient();

    // Query to find if the user exists, their active status, and their stored role
    const { data: existingStaff } = await adminClient
      .from("staff")
      .select("is_active, role")
      .eq("clerk_user_id", user.id)
      .single();

    // If account was explicitly deactivated by an admin, block synchronization
    if (existingStaff && !existingStaff.is_active) {
      return { success: false, error: "This staff account has been deactivated" };
    }

    // Dynamic role lookup: preserve DB role if already set, otherwise pull from Clerk metadata or default to receptionist
    const dbRole = existingStaff?.role as "admin" | "doctor" | "receptionist" | undefined;
    const role = dbRole || (user.publicMetadata?.role as "admin" | "doctor" | "receptionist") || "receptionist";

    // Validate the synchronized payload using Zod
    const validated = staffSyncSchema.safeParse({
      clerkUserId: user.id,
      fullName,
      email,
      role,
    });

    if (!validated.success) {
      return { 
        success: false, 
        error: `Validation failed: ${validated.error.issues.map((e) => e.message).join(", ")}` 
      };
    }

    // Safely upsert the mirrored staff details in the database
    const { data, error } = await adminClient
      .from("staff")
      .upsert(
        {
          clerk_user_id: validated.data.clerkUserId,
          full_name: validated.data.fullName,
          email: validated.data.email,
          role: validated.data.role,
          is_active: true,
        },
        { onConflict: "clerk_user_id" }
      )
      .select()
      .single();

    if (error) {
      return { success: false, error: `Database error: ${error.message}` };
    }

    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error?.message || "Internal server error during synchronization" };
  }
}

interface UpdateProfileResult {
  success: boolean;
  error?: string;
}

/**
 * Updates the currently logged in staff user's profile details.
 * Syncs the changes into Clerk (First/Last name) and Supabase database.
 */
export async function updateStaffProfile(
  fullName: string
): Promise<UpdateProfileResult> {
  try {
    // 1. Enforce active staff authentication
    const staff = await requireStaff();

    // 2. Input validation
    const trimmedName = fullName?.trim() ?? "";
    if (trimmedName.length < 2) {
      return { success: false, error: "Profile name must be at least 2 characters long" };
    }
    if (trimmedName.length > 100) {
      return { success: false, error: "Profile name is too long" };
    }

    // 3. Split name for Clerk updateUser
    const parts = trimmedName.split(/\s+/);
    const firstName = parts[0];
    const lastName = parts.slice(1).join(" ") || "";

    // 4. Update name in Clerk
    const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
    await clerk.users.updateUser(staff.clerk_user_id, {
      firstName,
      lastName: lastName || undefined,
    });

    try {
      const adminClient = createAdminClient();

      // 5. Update staff full_name in Supabase
      const { error: dbError } = await adminClient
        .from("staff")
        .update({ full_name: trimmedName })
        .eq("clerk_user_id", staff.clerk_user_id);

      if (dbError) {
        throw new Error(dbError.message);
      }

      // 6. Write to immutable audit_log
      const { error: auditError } = await adminClient.from("audit_log").insert({
        actor_clerk_id: staff.clerk_user_id,
        actor_staff_id: staff.id,
        action: "staff.profile_update",
        entity_type: "staff",
        entity_id: staff.id,
        metadata: {
          old_name: staff.full_name,
          new_name: trimmedName,
        },
      });

      if (auditError) {
        console.warn("Failed to write profile update audit log:", auditError.message);
      }

      // 7. Revalidate path
      revalidatePath("/settings");
      
      return { success: true };
    } catch (dbException: any) {
      console.error("Database operation failed, rolling back Clerk update:", dbException.message);
      
      // Rollback Clerk update to avoid inconsistency
      try {
        const oldParts = staff.full_name.split(/\s+/);
        const oldFirstName = oldParts[0];
        const oldLastName = oldParts.slice(1).join(" ") || "";
        await clerk.users.updateUser(staff.clerk_user_id, {
          firstName: oldFirstName,
          lastName: oldLastName || undefined,
        });
      } catch (rollbackError: any) {
        console.error("Failed to rollback Clerk user name update:", rollbackError.message);
      }

      return { success: false, error: `Database save failed: ${dbException.message}` };
    }
  } catch (error: any) {
    console.error("Exception in updateStaffProfile server action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}
