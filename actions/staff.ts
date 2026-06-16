"use server";

import { requireStaff } from "@/lib/auth";
import { query } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import { revalidatePath } from "next/cache";

interface UpdateProfileResult {
  success: boolean;
  error?: string;
}

/**
 * Updates the currently logged in staff user's profile details in the local database.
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

    // 3. Update staff full_name in the database
    const updateRes = await query(
      "UPDATE public.staff SET full_name = $1, updated_at = NOW() WHERE id = $2 RETURNING full_name",
      [trimmedName, staff.id]
    );

    if (updateRes.rows.length === 0) {
      return { success: false, error: "Staff profile could not be updated" };
    }

    // 4. Write to audit_log
    await writeAuditLog(
      staff.id,
      "staff.profile_update",
      "staff",
      staff.id,
      {
        old_name: staff.full_name,
        new_name: trimmedName,
      }
    );

    // 5. Revalidate paths
    revalidatePath("/settings");
    
    return { success: true };
  } catch (error: any) {
    console.error("Exception in updateStaffProfile server action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}
