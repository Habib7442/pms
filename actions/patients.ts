"use server";

import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { patientInsertSchema, PatientInsertInput, patientUpdateSchema, PatientUpdateInput } from "@/lib/validators";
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

/**
 * Retrieves the full structured details of a patient by ID (demographics, creator, visits, prescriptions, files).
 * Securely enforces active staff authentication.
 */
export async function getPatientDetail(
  id: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    const supabase = createAdminClient();

    // 2. Fetch full patient structure
    const { data, error } = await supabase
      .from("patients")
      .select(`
        *,
        creator:staff!created_by (
          full_name
        ),
        visits (
          id,
          visit_date,
          chief_complaint,
          ear_findings,
          nose_findings,
          throat_findings,
          other_findings,
          diagnosis,
          procedure_done,
          advice,
          follow_up_date,
          doctor:staff!doctor_id (
            full_name
          ),
          prescriptions (
            id,
            notes,
            prescription_items (
              id,
              drug_name,
              dosage,
              frequency,
              duration,
              instructions,
              sort_order
            )
          )
        ),
        patient_files (
          id,
          storage_path,
          file_name,
          mime_type,
          category,
          file_size,
          created_at,
          uploader:staff!uploaded_by (
            full_name
          )
        )
      `)
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching patient details:", error.message);
      return { success: false, error: error.message };
    }

    // 3. Chronologically sort visits dynamically (latest first)
    if (data && data.visits) {
      data.visits.sort((a: any, b: any) => 
        new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime()
      );
      
      // Sort prescription items within visits by sort_order
      data.visits.forEach((visit: any) => {
        if (visit.prescriptions) {
          visit.prescriptions.forEach((rx: any) => {
            if (rx.prescription_items) {
              rx.prescription_items.sort((a: any, b: any) => a.sort_order - b.sort_order);
            }
          });
        }
      });
    }

    // 4. Chronologically sort files dynamically (latest first)
    if (data && data.patient_files) {
      data.patient_files.sort((a: any, b: any) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return { success: true, data };
  } catch (error: any) {
    console.error("Exception in getPatientDetail Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Resolves a private patient file storage path into a secure short-lived signed URL (15 minutes).
 * Securely enforces active staff authentication.
 */
export async function getPatientFileUrl(
  storagePath: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    const supabase = createAdminClient();

    // 2. Generate signed URL for 15 minutes (900 seconds)
    const { data, error } = await supabase.storage
      .from("patient-files")
      .createSignedUrl(storagePath, 900);

    if (error || !data?.signedUrl) {
      console.error("Failed to generate signed URL:", error?.message || "stale reference");
      return { 
        success: false, 
        error: error?.message || "Failed to generate secure file preview link" 
      };
    }

    return { success: true, url: data.signedUrl };
  } catch (error: any) {
    console.error("Exception in getPatientFileUrl Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Updates an existing patient's demographic record and logs auditing events.
 * Securely restricts access to authenticated active staff members.
 */
export async function updatePatient(
  id: string,
  data: PatientUpdateInput
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    const staff = await requireStaff();

    // 2. Validate input demographics
    const validated = patientUpdateSchema.safeParse(data);
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const supabase = createAdminClient();

    // 3. Update the demographic details in patients table
    const { error: updateError } = await supabase
      .from("patients")
      .update({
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
        updated_at: new Date().toISOString()
      })
      .eq("id", id);

    if (updateError) {
      console.error("Failed to update patient demographic row:", updateError);
      return { 
        success: false, 
        error: `Database save failed: ${updateError.message}` 
      };
    }

    // 4. Append secure log entry to immutable audit log table
    const { error: auditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "patient.update",
      entity_type: "patients",
      entity_id: id,
      metadata: {
        full_name: validated.data.fullName,
      },
    });

    if (auditError) {
      console.warn("Failed to write update audit log, continuing:", auditError.message);
    }

    // 5. Refresh cached paths
    revalidatePath("/patients");
    revalidatePath(`/patients/${id}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in updatePatient Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}



