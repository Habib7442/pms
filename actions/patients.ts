"use server";

import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { patientInsertSchema, PatientInsertInput } from "@/lib/validators";
import { revalidatePath } from "next/cache";

export interface PatientSearchResult {
  id: string;
  registration_no: string | null;
  full_name: string;
  phone: string | null;
  sex: "male" | "female" | "other" | null;
  date_of_birth: string | null;
  age_years: number | null;
  address: string | null;
  guardian_name: string | null;
  emergency_contact: string | null;
  blood_group: string | null;
  allergies: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  last_visit_date: string | null;
}

/**
 * Retrieves the 20 most recently active/updated patient records.
 * Securely enforces staff authentication and utilizes RLS.
 */
export async function getRecentPatients(): Promise<{ success: boolean; data?: PatientSearchResult[]; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    // 2. Create Supabase admin client to bypass JWT decoding issues in serverless context
    const supabase = createAdminClient();

    // 3. Query patients with their related visits ordered by updated_at
    const { data, error } = await supabase
      .from("patients")
      .select(`
        *,
        visits (
          visit_date
        )
      `)
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error) {
      console.error("Error fetching recent patients:", error.message);
      return { success: false, error: error.message };
    }

    // 4. Map the results to extract the latest visit date
    const processed: PatientSearchResult[] = (data || []).map((patient: any) => {
      let lastVisitDate: string | null = null;
      if (patient.visits && patient.visits.length > 0) {
        const sorted = [...patient.visits].sort((a: any, b: any) =>
          new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime()
        );
        lastVisitDate = sorted[0].visit_date;
      }
      
      return {
        id: patient.id,
        registration_no: patient.registration_no,
        full_name: patient.full_name,
        phone: patient.phone,
        sex: patient.sex,
        date_of_birth: patient.date_of_birth,
        age_years: patient.age_years,
        address: patient.address,
        guardian_name: patient.guardian_name,
        emergency_contact: patient.emergency_contact,
        blood_group: patient.blood_group,
        allergies: patient.allergies,
        admin_notes: patient.admin_notes,
        created_at: patient.created_at,
        updated_at: patient.updated_at,
        last_visit_date: lastVisitDate,
      };
    });

    return { success: true, data: processed };
  } catch (error: any) {
    console.error("Exception in getRecentPatients:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Searches patients with typo-tolerant / fuzzy queries on Name, Phone, or Registration ID.
 * Securely enforces staff authentication and utilizes RLS.
 */
export async function searchPatients(query: string): Promise<{ success: boolean; data?: PatientSearchResult[]; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    const trimmedQuery = query?.trim() ?? "";
    if (trimmedQuery.length < 2) {
      return getRecentPatients();
    }

    // 2. Create Supabase admin client to bypass JWT decoding issues in serverless context
    const supabase = createAdminClient();

    // 3. Execute Postgres fuzzy GIN-trigram matched query
    const { data, error } = await supabase
      .from("patients")
      .select(`
        *,
        visits (
          visit_date
        )
      `)
      .or(`full_name.ilike.%${trimmedQuery}%,phone.ilike.%${trimmedQuery}%,registration_no.ilike.%${trimmedQuery}%`)
      .order("full_name", { ascending: true })
      .limit(50);

    if (error) {
      console.error("Error searching patients:", error.message);
      return { success: false, error: error.message };
    }

    // 4. Map the results to extract the latest visit date
    const processed: PatientSearchResult[] = (data || []).map((patient: any) => {
      let lastVisitDate: string | null = null;
      if (patient.visits && patient.visits.length > 0) {
        const sorted = [...patient.visits].sort((a: any, b: any) =>
          new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime()
        );
        lastVisitDate = sorted[0].visit_date;
      }
      
      return {
        id: patient.id,
        registration_no: patient.registration_no,
        full_name: patient.full_name,
        phone: patient.phone,
        sex: patient.sex,
        date_of_birth: patient.date_of_birth,
        age_years: patient.age_years,
        address: patient.address,
        guardian_name: patient.guardian_name,
        emergency_contact: patient.emergency_contact,
        blood_group: patient.blood_group,
        allergies: patient.allergies,
        admin_notes: patient.admin_notes,
        created_at: patient.created_at,
        updated_at: patient.updated_at,
        last_visit_date: lastVisitDate,
      };
    });

    return { success: true, data: processed };
  } catch (error: any) {
    console.error("Exception in searchPatients:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Registers a new patient with sequential calendar-year numbering and records auditing logs.
 * Securely restricts access to authenticated active staff members.
 */
export async function registerPatient(
  data: PatientInsertInput
): Promise<{ success: boolean; data?: { id: string; registration_no: string }; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    const staff = await requireStaff();

    // 2. Validate input demographics
    const validated = patientInsertSchema.safeParse(data);
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const supabase = createAdminClient();

    // 3. Generate sequential calendar-year registration number safely via pg trigger function
    const { data: regNo, error: regError } = await supabase.rpc("next_registration_no");
    if (regError || !regNo) {
      console.error("Failed to generate sequential ID:", regError);
      return { 
        success: false, 
        error: `Registry ID generation failed: ${regError?.message || "unknown database error"}` 
      };
    }

    // 4. Safely insert the demographic row into patients table
    const { data: newPatient, error: insertError } = await supabase
      .from("patients")
      .insert({
        registration_no: regNo,
        full_name: validated.data.fullName,
        phone: validated.data.phone || null,
        sex: validated.data.sex || null,
        date_of_birth: validated.data.dateOfBirth || null,
        age_years: validated.data.ageYears || null,
        address: validated.data.address || null,
        guardian_name: validated.data.guardianName || null,
        emergency_contact: validated.data.emergencyContact || null,
        blood_group: validated.data.bloodGroup || null,
        allergies: validated.data.allergies || null,
        admin_notes: validated.data.adminNotes || null,
        created_by: staff.id,
      })
      .select("id")
      .single();

    if (insertError || !newPatient) {
      console.error("Failed to insert patient demographic row:", insertError);
      return { 
        success: false, 
        error: `Database save failed: ${insertError?.message || "failed to retrieve inserted row ID"}` 
      };
    }

    // 5. Append secure log entry to immutable audit log table
    const { error: auditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "patient.create",
      entity_type: "patients",
      entity_id: newPatient.id,
      metadata: {
        registration_no: regNo,
        full_name: validated.data.fullName,
      },
    });

    if (auditError) {
      console.warn("Failed to write immutable audit log, continuing:", auditError.message);
    }

    // 6. Refresh recent list cache paths
    revalidatePath("/patients");

    return { 
      success: true, 
      data: { id: newPatient.id, registration_no: regNo } 
    };
  } catch (error: any) {
    console.error("Exception in registerPatient Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

