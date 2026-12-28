import { auth } from "@/auth";
import { query } from "./db";
import { cache } from "react";
import { DEMO_MODE, DEMO_STAFF_ID } from "./demo/config";

export interface DbStaff {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "doctor" | "receptionist";
  is_active: boolean;
  must_change_password: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Retrieves the database record for the currently signed-in NextAuth user.
 * Runs on the server via public connection pool.
 * Memoized using React's cache to avoid duplicate queries within the same request lifecycle.
 */
export const getCurrentStaff = cache(async (): Promise<DbStaff | null> => {
  const session = await auth();
  if (!session?.user?.email) return null;

  if (DEMO_MODE) {
    const createdAt = new Date("2026-01-01");
    return {
      id: DEMO_STAFF_ID,
      email: session.user.email,
      full_name: "Demo Doctor",
      role: "admin",
      is_active: true,
      must_change_password: false,
      created_at: createdAt,
      updated_at: createdAt,
    };
  }

  try {
    const res = await query(
      "SELECT id, email, full_name, role, is_active, must_change_password, created_at, updated_at FROM public.staff WHERE email = $1",
      [session.user.email.toLowerCase().trim()]
    );

    if (res.rows.length === 0) {
      return null;
    }

    return res.rows[0] as DbStaff;
  } catch (error) {
    console.error("Error retrieving current staff record:", error);
    return null;
  }
});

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
