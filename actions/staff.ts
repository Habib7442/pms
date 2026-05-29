"use server";

import { currentUser } from "@clerk/nextjs/server";
import { createAdminClient } from "@/lib/supabase/server";
import { staffSyncSchema } from "@/lib/validators";
import { revalidatePath } from "next/cache";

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
