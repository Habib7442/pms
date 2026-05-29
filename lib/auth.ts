import { auth } from "@clerk/nextjs/server";
import { createAdminClient } from "./supabase/server";

export interface DbStaff {
  id: string;
  clerk_user_id: string;
  full_name: string;
  email: string | null;
  role: "admin" | "doctor" | "receptionist";
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Retrieves the database record for the currently signed-in Clerk user.
 * Runs on the server via adminClient.
 */
export async function getCurrentStaff(): Promise<DbStaff | null> {
  const { userId } = await auth();
  if (!userId) return null;

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("staff")
    .select("*")
    .eq("clerk_user_id", userId)
    .single();

  if (error || !data) {
    return null;
  }

  return data as DbStaff;
}

/**
 * Assures that the caller is authenticated as an active staff member.
 * Throws an error otherwise.
 */
export async function requireStaff(): Promise<DbStaff> {
  const staff = await getCurrentStaff();

  if (!staff) {
    throw new Error("Unauthorized: Active staff record not found");
  }

  if (!staff.is_active) {
    throw new Error("Unauthorized: This staff account has been deactivated");
  }

  return staff;
}

/**
 * Assures that the caller is authenticated and possesses one of the authorized roles.
 * Throws an error otherwise.
 */
export async function requireRole(
  roles: ("admin" | "doctor" | "receptionist")[]
): Promise<DbStaff> {
  const staff = await requireStaff();

  if (!roles.includes(staff.role)) {
    throw new Error(
      `Forbidden: Access denied. Required role: ${roles.join(" or ")}`
    );
  }

  return staff;
}
