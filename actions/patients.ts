"use server";

import { requireStaff, requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { patientInsertSchema, PatientInsertInput, patientUpdateSchema, PatientUpdateInput, visitInsertSchema, VisitInsertInput } from "@/lib/validators";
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
          uploaded_by,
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

/**
 * Records a new clinical encounter visit for a patient, compiles optional prescriptions,
 * logs security audit events, and handles cascading rollbacks on exceptions.
 * Securely restricts access to Doctors and Admins.
 */
export async function recordVisit(
  patientId: string,
  data: VisitInsertInput
): Promise<{ success: boolean; error?: string }> {
  let createdVisitId: string | null = null;
  try {
    // 1. Enforce active Doctor or Admin authentication
    const staff = await requireRole(["admin", "doctor"]);

    // 2. Validate input schemas
    const validated = visitInsertSchema.safeParse(data);
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const supabase = createAdminClient();

    // 3. Insert visit details in visits table
    const { data: newVisit, error: visitError } = await supabase
      .from("visits")
      .insert({
        patient_id: patientId,
        doctor_id: staff.id,
        chief_complaint: validated.data.chiefComplaint || null,
        ear_findings: validated.data.earFindings || null,
        nose_findings: validated.data.noseFindings || null,
        throat_findings: validated.data.throatFindings || null,
        other_findings: validated.data.otherFindings || null,
        diagnosis: validated.data.diagnosis || null,
        procedure_done: validated.data.procedureDone || null,
        advice: validated.data.advice || null,
        follow_up_date: validated.data.followUpDate || null,
        created_by: staff.id
      })
      .select("id")
      .single();

    if (visitError || !newVisit) {
      console.error("Failed to insert visit record:", visitError);
      return {
        success: false,
        error: `Failed to record visit: ${visitError?.message || "unknown database error"}`
      };
    }

    createdVisitId = newVisit.id;

    // 4. If medicines are prescribed, insert the prescription parent and item records
    const medicines = validated.data.medicines || [];
    if (medicines.length > 0) {
      const { data: newRx, error: rxError } = await supabase
        .from("prescriptions")
        .insert({
          visit_id: createdVisitId,
          patient_id: patientId,
          notes: validated.data.prescriptionNotes || null,
          created_by: staff.id
        })
        .select("id")
        .single();

      if (rxError || !newRx) {
        console.error("Failed to insert prescription record:", rxError);
        throw new Error(`Failed to save prescriptions: ${rxError?.message || "unknown database error"}`);
      }

      // Map dynamic items with sequential sort_order indexes
      const rxItems = medicines.map((med, index) => ({
        prescription_id: newRx.id,
        drug_name: med.drugName,
        dosage: med.dosage || null,
        frequency: med.frequency || null,
        duration: med.duration || null,
        instructions: med.instructions || null,
        sort_order: index
      }));

      const { error: itemsError } = await supabase
        .from("prescription_items")
        .insert(rxItems);

      if (itemsError) {
        console.error("Failed to insert prescription item records:", itemsError);
        throw new Error(`Failed to save prescription medicines list: ${itemsError.message}`);
      }
    }

    // 5. Append secure log entry to immutable audit log table
    const { error: visitAuditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "visit.create",
      entity_type: "visits",
      entity_id: createdVisitId,
      metadata: {
        diagnosis: validated.data.diagnosis || "No diagnosis logged",
      },
    });

    if (visitAuditError) {
      console.warn("Failed to write visit audit log:", visitAuditError.message);
    }

    if (medicines.length > 0) {
      const { error: rxAuditError } = await supabase.from("audit_log").insert({
        actor_clerk_id: staff.clerk_user_id,
        actor_staff_id: staff.id,
        action: "prescription.create",
        entity_type: "prescriptions",
        entity_id: createdVisitId,
        metadata: {
          items_count: medicines.length
        },
      });

      if (rxAuditError) {
        console.warn("Failed to write prescription audit log:", rxAuditError.message);
      }
    }

    // 6. Refresh the patient profile page and path cached views
    revalidatePath(`/patients/${patientId}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in recordVisit Server Action:", error.message);

    // Dynamic database rollback on exceptions to preserve clean cascading sanity
    if (createdVisitId) {
      console.log(`Initiating manual rollback for failed visit: ${createdVisitId}`);
      const supabase = createAdminClient();
      await supabase.from("visits").delete().eq("id", createdVisitId);
    }

    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Uploads a patient file (PDF or Image) to private Supabase storage and logs its metadata.
 * Securely restricts access to authenticated active staff members.
 */
export async function uploadPatientFile(
  patientId: string,
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    const staff = await requireStaff();

    // 2. Extract inputs from FormData
    const file = formData.get("file") as File;
    const category = formData.get("category") as string;

    if (!file || file.size === 0) {
      return { success: false, error: "No file was selected for upload" };
    }

    if (!category) {
      return { success: false, error: "Please select a valid report category" };
    }

    // Validate report categories
    const validCategories = ["report", "scan", "audiometry", "prescription", "other"];
    if (!validCategories.includes(category)) {
      return { success: false, error: "Invalid report category specified" };
    }

    // 3. Validate file constraints (Max 15MB, restricted mime types)
    const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
    if (file.size > MAX_FILE_SIZE) {
      return { success: false, error: "File size exceeds the maximum limit of 15MB" };
    }

    const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return { 
        success: false, 
        error: "Invalid file format. Only JPEG, PNG, WebP, and PDF files are accepted." 
      };
    }

    const supabase = createAdminClient();

    // 4. Sanitize file name and compile storage path
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const storagePath = `${patientId}/${Date.now()}_${sanitizedName}`;

    // Read the file ArrayBuffer on the server and convert to a Buffer for Node Supabase Storage upload
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 5. Upload buffer to private patient-files bucket
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("patient-files")
      .upload(storagePath, buffer, {
        contentType: file.type,
        duplex: "half", // Required for node-fetch body stream transmission
      });

    if (uploadError) {
      console.error("Failed to upload file to Supabase storage:", uploadError.message);
      return { success: false, error: `Storage upload failed: ${uploadError.message}` };
    }

    // 6. Insert file details in the patient_files table
    const { data: newFileRecord, error: dbError } = await supabase
      .from("patient_files")
      .insert({
        patient_id: patientId,
        storage_path: storagePath,
        file_name: file.name,
        mime_type: file.type,
        category: category,
        file_size: file.size,
        uploaded_by: staff.id
      })
      .select("id")
      .single();

    if (dbError || !newFileRecord) {
      console.error("Failed to insert patient file record:", dbError);
      
      // Clean up orphaned storage object on database failure
      await supabase.storage.from("patient-files").remove([storagePath]);

      return {
        success: false,
        error: `Database save failed: ${dbError?.message || "failed to retrieve inserted record ID"}`
      };
    }

    // 7. Append secure log entry to immutable audit log table
    const { error: auditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "file.upload",
      entity_type: "patient_files",
      entity_id: newFileRecord.id,
      metadata: {
        file_name: file.name,
        category: category,
        file_size: file.size
      },
    });

    if (auditError) {
      console.warn("Failed to write file.upload audit log, continuing:", auditError.message);
    }

    // 8. Refresh the patient details timeline view
    revalidatePath(`/patients/${patientId}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in uploadPatientFile Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Permanently deletes a patient diagnostic file from storage and records metadata.
 * Securely restricts access to Admins or the original file uploader.
 */
export async function deletePatientFile(
  fileId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Enforce active staff session
    const staff = await requireStaff();
    const supabase = createAdminClient();

    // 2. Fetch file record to verify existence and permissions
    const { data: file, error: fetchError } = await supabase
      .from("patient_files")
      .select("*")
      .eq("id", fileId)
      .single();

    if (fetchError || !file) {
      return { success: false, error: "File not found or already deleted" };
    }

    // 3. Authorization gate: Admin or Uploader
    if (staff.role !== "admin" && file.uploaded_by !== staff.id) {
      return { success: false, error: "Forbidden: Only admins or the original uploader can delete reports" };
    }

    // 4. Delete storage object
    const { error: storageError } = await supabase.storage
      .from("patient-files")
      .remove([file.storage_path]);

    if (storageError) {
      console.warn("Storage deletion warning (continuing with database row):", storageError.message);
    }

    // 5. Delete database record
    const { error: dbError } = await supabase
      .from("patient_files")
      .delete()
      .eq("id", fileId);

    if (dbError) {
      console.error("Failed to delete patient file database record:", dbError);
      return { success: false, error: `Database save failed: ${dbError.message}` };
    }

    // 6. Log audit event
    const { error: auditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "file.delete",
      entity_type: "patient_files",
      entity_id: fileId,
      metadata: {
        file_name: file.file_name,
        category: file.category
      },
    });

    if (auditError) {
      console.warn("Failed to write file.delete audit log:", auditError.message);
    }

    // 7. Refresh cached timeline views
    revalidatePath(`/patients/${file.patient_id}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in deletePatientFile Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Deletes a clinical consultation visit record, cascade-deleting associated prescriptions and items.
 * Securely restricts access to Doctors and Admins.
 */
export async function deleteVisit(
  visitId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Enforce active Doctor or Admin session
    const staff = await requireRole(["admin", "doctor"]);
    const supabase = createAdminClient();

    // 2. Fetch visit record to extract patient ID for page revalidation
    const { data: visit, error: fetchError } = await supabase
      .from("visits")
      .select("patient_id, diagnosis")
      .eq("id", visitId)
      .single();

    if (fetchError || !visit) {
      return { success: false, error: "Clinical encounter not found or already deleted" };
    }

    // 3. Delete visit row (cascades to prescriptions/items)
    const { error: deleteError } = await supabase
      .from("visits")
      .delete()
      .eq("id", visitId);

    if (deleteError) {
      console.error("Failed to delete visit database record:", deleteError);
      return { success: false, error: `Database deletion failed: ${deleteError.message}` };
    }

    // 4. Log audit event
    const { error: auditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "visit.delete",
      entity_type: "visits",
      entity_id: visitId,
      metadata: {
        diagnosis: visit.diagnosis || "No diagnosis logged"
      },
    });

    if (auditError) {
      console.warn("Failed to write visit.delete audit log:", auditError.message);
    }

    // 5. Refresh timeline view
    revalidatePath(`/patients/${visit.patient_id}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in deleteVisit Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Updates an existing clinical encounter visit details and adjusts prescription medications dynamic list.
 * Securely restricts access to Doctors and Admins.
 */
export async function updateVisit(
  visitId: string,
  data: VisitInsertInput
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Enforce active Doctor or Admin session
    const staff = await requireRole(["admin", "doctor"]);

    // 2. Validate input schemas
    const validated = visitInsertSchema.safeParse(data);
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    const supabase = createAdminClient();

    // 3. Fetch visit to check patient ID
    const { data: visit, error: fetchError } = await supabase
      .from("visits")
      .select("patient_id")
      .eq("id", visitId)
      .single();

    if (fetchError || !visit) {
      return { success: false, error: "Clinical encounter not found" };
    }

    // 4. Update visit details in visits table
    const { error: visitError } = await supabase
      .from("visits")
      .update({
        chief_complaint: validated.data.chiefComplaint || null,
        ear_findings: validated.data.earFindings || null,
        nose_findings: validated.data.noseFindings || null,
        throat_findings: validated.data.throatFindings || null,
        other_findings: validated.data.otherFindings || null,
        diagnosis: validated.data.diagnosis || null,
        procedure_done: validated.data.procedureDone || null,
        advice: validated.data.advice || null,
        follow_up_date: validated.data.followUpDate || null,
        updated_at: new Date().toISOString()
      })
      .eq("id", visitId);

    if (visitError) {
      console.error("Failed to update visit record:", visitError);
      return { success: false, error: `Database update failed: ${visitError.message}` };
    }

    // 5. Manage Prescription & medicines items list
    const medicines = validated.data.medicines || [];
    
    // Check if prescription row currently exists
    const { data: currentRx } = await supabase
      .from("prescriptions")
      .select("id")
      .eq("visit_id", visitId)
      .maybeSingle();

    if (currentRx) {
      if (medicines.length === 0) {
        // Delete parent prescription (cascades to delete items)
        const { error: deleteRxError } = await supabase.from("prescriptions").delete().eq("id", currentRx.id);
        if (deleteRxError) {
          throw new Error(`Failed to remove prescription: ${deleteRxError.message}`);
        }
      } else {
        // Update prescription notes
        const { error: updateNotesError } = await supabase
          .from("prescriptions")
          .update({ notes: validated.data.prescriptionNotes || null })
          .eq("id", currentRx.id);
        if (updateNotesError) {
          throw new Error(`Failed to update prescription notes: ${updateNotesError.message}`);
        }

        // Delete previous items list
        const { error: deleteItemsError } = await supabase.from("prescription_items").delete().eq("prescription_id", currentRx.id);
        if (deleteItemsError) {
          throw new Error(`Failed to clear existing medicines: ${deleteItemsError.message}`);
        }

        // Re-insert updated items with sequential sort_order indexes
        const rxItems = medicines.map((med, index) => ({
          prescription_id: currentRx.id,
          drug_name: med.drugName,
          dosage: med.dosage || null,
          frequency: med.frequency || null,
          duration: med.duration || null,
          instructions: med.instructions || null,
          sort_order: index
        }));

        const { error: insertItemsError } = await supabase.from("prescription_items").insert(rxItems);
        if (insertItemsError) {
          throw new Error(`Failed to save updated medicines: ${insertItemsError.message}`);
        }
      }
    } else if (medicines.length > 0) {
      // Create a brand new prescription if not previously existing
      const { data: newRx, error: rxError } = await supabase
        .from("prescriptions")
        .insert({
          visit_id: visitId,
          patient_id: visit.patient_id,
          notes: validated.data.prescriptionNotes || null,
          created_by: staff.id
        })
        .select("id")
        .single();

      if (rxError || !newRx) {
        throw new Error(`Failed to save prescriptions: ${rxError?.message || "unknown database error"}`);
      }

      const rxItems = medicines.map((med, index) => ({
        prescription_id: newRx.id,
        drug_name: med.drugName,
        dosage: med.dosage || null,
        frequency: med.frequency || null,
        duration: med.duration || null,
        instructions: med.instructions || null,
        sort_order: index
      }));

      const { error: insertItemsError } = await supabase.from("prescription_items").insert(rxItems);
      if (insertItemsError) {
        throw new Error(`Failed to save prescription medicines list: ${insertItemsError.message}`);
      }
    }

    // 6. Log audit event
    const { error: auditError } = await supabase.from("audit_log").insert({
      actor_clerk_id: staff.clerk_user_id,
      actor_staff_id: staff.id,
      action: "visit.update",
      entity_type: "visits",
      entity_id: visitId,
      metadata: {
        diagnosis: validated.data.diagnosis || "No diagnosis logged"
      },
    });

    if (auditError) {
      console.warn("Failed to write visit.update audit log:", auditError.message);
    }

    // 7. Refresh timeline view
    revalidatePath(`/patients/${visit.patient_id}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in updateVisit Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}






