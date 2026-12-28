"use server";

import { requireStaff, requireRole } from "@/lib/auth";
import { query, pool } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import { saveFileLocal, deleteFileLocal } from "@/lib/files";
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
 * Securely enforces staff authentication.
 */
export async function getRecentPatients(): Promise<{ success: boolean; data?: PatientSearchResult[]; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    // 2. Query patients with their related visits ordered by updated_at
    const res = await query(`
      SELECT p.*, 
             (SELECT MAX(visit_date) FROM public.visits v WHERE v.patient_id = p.id) as last_visit_date
      FROM public.patients p
      ORDER BY p.updated_at DESC
      LIMIT 20
    `);

    // 3. Map the results
    const processed: PatientSearchResult[] = res.rows.map((patient: any) => ({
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
      created_at: new Date(patient.created_at).toISOString(),
      updated_at: new Date(patient.updated_at).toISOString(),
      last_visit_date: patient.last_visit_date ? new Date(patient.last_visit_date).toISOString() : null,
    }));

    return { success: true, data: processed };
  } catch (error: any) {
    console.error("Exception in getRecentPatients:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Searches patients with typo-tolerant / fuzzy queries on Name, Phone, or Registration ID.
 * Securely enforces staff authentication.
 */
export async function searchPatients(queryStr: string): Promise<{ success: boolean; data?: PatientSearchResult[]; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    const trimmedQuery = queryStr?.trim() ?? "";
    if (trimmedQuery.length < 2) {
      return getRecentPatients();
    }

    // 2. Execute Postgres query
    const res = await query(`
      SELECT p.*,
             (SELECT MAX(visit_date) FROM public.visits v WHERE v.patient_id = p.id) as last_visit_date
      FROM public.patients p
      WHERE p.full_name ILIKE $1 
         OR p.phone ILIKE $1 
         OR p.registration_no ILIKE $1
      ORDER BY p.full_name ASC
      LIMIT 50
    `, [`%${trimmedQuery}%`]);

    // 3. Map the results
    const processed: PatientSearchResult[] = res.rows.map((patient: any) => ({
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
      created_at: new Date(patient.created_at).toISOString(),
      updated_at: new Date(patient.updated_at).toISOString(),
      last_visit_date: patient.last_visit_date ? new Date(patient.last_visit_date).toISOString() : null,
    }));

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

    // 3. Generate sequential calendar-year registration number safely via pg function
    const regNoRes = await query("SELECT public.next_registration_no() as reg_no");
    const regNo = regNoRes.rows[0]?.reg_no;
    if (!regNo) {
      return { 
        success: false, 
        error: "Registry ID generation failed" 
      };
    }

    // 4. Safely insert the demographic row into patients table
    const insertRes = await query(`
      INSERT INTO public.patients (
        registration_no, full_name, phone, sex, date_of_birth, age_years, 
        address, guardian_name, emergency_contact, blood_group, allergies, 
        admin_notes, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
      ) RETURNING id
    `, [
      regNo,
      validated.data.fullName,
      validated.data.phone || null,
      validated.data.sex || null,
      validated.data.dateOfBirth || null,
      validated.data.ageYears ?? null,
      validated.data.address || null,
      validated.data.guardianName || null,
      validated.data.emergencyContact || null,
      validated.data.bloodGroup || null,
      validated.data.allergies || null,
      validated.data.adminNotes || null,
      staff.id
    ]);

    const newPatient = insertRes.rows[0];
    if (!newPatient) {
      return { 
        success: false, 
        error: "Database save failed: failed to retrieve inserted row ID" 
      };
    }

    // 5. Append secure log entry to immutable audit log table
    await writeAuditLog(
      staff.id,
      "patient.create",
      "patients",
      newPatient.id,
      {
        registration_no: regNo,
        full_name: validated.data.fullName,
      }
    );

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
 * Receptionists only receive visit IDs and dates (to link uploads), never clinical content.
 */
export async function getPatientDetail(
  id: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    const staff = await requireStaff();
    const canViewClinical = staff.role === "admin" || staff.role === "doctor";

    // Validate if ID is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return { success: false, error: "Invalid patient ID format" };
    }

    // 2. Fetch patient details and creator name
    const patientRes = await query(`
      SELECT p.*, s.full_name as creator_name 
      FROM public.patients p
      LEFT JOIN public.staff s ON p.created_by = s.id
      WHERE p.id = $1
    `, [id]);

    if (patientRes.rows.length === 0) {
      return { success: false, error: "Patient record not found" };
    }

    const patient = patientRes.rows[0];

    // 3. Fetch visits and their doctors
    const visitsRes = canViewClinical
      ? await query(`
          SELECT v.*, s.full_name as doctor_name 
          FROM public.visits v
          LEFT JOIN public.staff s ON v.doctor_id = s.id
          WHERE v.patient_id = $1
          ORDER BY v.visit_date DESC
        `, [id])
      : await query(`
          SELECT v.id, v.visit_date
          FROM public.visits v
          WHERE v.patient_id = $1
          ORDER BY v.visit_date DESC
        `, [id]);

    // 4. Fetch prescriptions and items for this patient
    const rxRows = canViewClinical
      ? (await query(`
          SELECT r.*,
                 (SELECT json_agg(i ORDER BY i.sort_order) 
                  FROM public.prescription_items i 
                  WHERE i.prescription_id = r.id) as prescription_items
          FROM public.prescriptions r
          WHERE r.patient_id = $1
        `, [id])).rows
      : [];

    // 5. Fetch patient files and their uploaders
    const filesRes = await query(`
      SELECT f.*, s.full_name as uploader_name
      FROM public.patient_files f
      LEFT JOIN public.staff s ON f.uploaded_by = s.id
      WHERE f.patient_id = $1
        AND ($2 OR f.category <> 'observation')
      ORDER BY f.created_at DESC
    `, [id, canViewClinical]);

    // 6. Map prescriptions to visits
    const rxMap = new Map();
    rxRows.forEach((rx: any) => {
      if (!rxMap.has(rx.visit_id)) {
        rxMap.set(rx.visit_id, []);
      }
      rxMap.get(rx.visit_id).push({
        id: rx.id,
        notes: rx.notes,
        prescription_items: rx.prescription_items || []
      });
    });

    // 7. Format visits
    const formattedVisits = visitsRes.rows.map((v: any) => !canViewClinical ? {
      id: v.id,
      visit_date: new Date(v.visit_date).toISOString()
    } : {
      id: v.id,
      visit_date: new Date(v.visit_date).toISOString(),
      chief_complaint: v.chief_complaint,
      ear_findings: v.ear_findings,
      nose_findings: v.nose_findings,
      throat_findings: v.throat_findings,
      other_findings: v.other_findings,
      diagnosis: v.diagnosis,
      procedure_done: v.procedure_done,
      advice: v.advice,
      follow_up_date: v.follow_up_date,
      doctor: {
        full_name: v.doctor_name || "Unknown Doctor"
      },
      prescriptions: rxMap.get(v.id) || []
    });

    // 8. Format files
    const formattedFiles = filesRes.rows.map((f: any) => ({
      id: f.id,
      visit_id: f.visit_id,
      storage_path: f.storage_path,
      file_name: f.file_name,
      mime_type: f.mime_type,
      category: f.category,
      file_size: parseInt(f.file_size || "0", 10),
      created_at: new Date(f.created_at).toISOString(),
      uploaded_by: f.uploaded_by,
      uploader: {
        full_name: f.uploader_name || "Unknown Staff"
      }
    }));

    // Assemble final structured response
    const fullData = {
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
      created_at: new Date(patient.created_at).toISOString(),
      updated_at: new Date(patient.updated_at).toISOString(),
      creator: {
        full_name: patient.creator_name || "Unknown Creator"
      },
      visits: formattedVisits,
      patient_files: formattedFiles
    };

    return { success: true, data: fullData };
  } catch (error: any) {
    console.error("Exception in getPatientDetail Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Resolves a private patient file storage path into a secure short-lived preview endpoint.
 * Securely enforces active staff authentication.
 */
export async function getPatientFileUrl(
  storagePath: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    // 1. Enforce active staff authentication
    await requireStaff();

    // 2. Query file ID by storage path
    const res = await query(
      "SELECT id FROM public.patient_files WHERE storage_path = $1",
      [storagePath]
    );

    if (res.rows.length === 0) {
      return { success: false, error: "File record not found" };
    }

    const fileId = res.rows[0].id;

    // 3. Return the secure streaming API URL
    return { success: true, url: `/api/files/${fileId}` };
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

    // 3. Update the demographic details in patients table
    const updateRes = await query(`
      UPDATE public.patients SET 
        full_name = $1, 
        phone = $2, 
        sex = $3, 
        date_of_birth = $4, 
        age_years = $5,
        address = $6, 
        guardian_name = $7, 
        emergency_contact = $8, 
        blood_group = $9,
        allergies = $10, 
        admin_notes = $11, 
        updated_at = NOW()
      WHERE id = $12
      RETURNING id
    `, [
      validated.data.fullName,
      validated.data.phone || null,
      validated.data.sex || null,
      validated.data.dateOfBirth || null,
      validated.data.ageYears ?? null,
      validated.data.address || null,
      validated.data.guardianName || null,
      validated.data.emergencyContact || null,
      validated.data.bloodGroup || null,
      validated.data.allergies || null,
      validated.data.adminNotes || null,
      id
    ]);

    if (updateRes.rows.length === 0) {
      return { 
        success: false, 
        error: "Patient record not found or could not be updated" 
      };
    }

    // 4. Append secure log entry to immutable audit log table
    await writeAuditLog(
      staff.id,
      "patient.update",
      "patients",
      id,
      {
        full_name: validated.data.fullName,
      }
    );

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
 * logs security audit events, and handles transactions.
 * Securely restricts access to Doctors and Admins.
 */
export async function recordVisit(
  patientId: string,
  data: VisitInsertInput
): Promise<{ success: boolean; visitId?: string; error?: string }> {
  // 1. Enforce active Doctor or Admin authentication
  const staff = await requireRole(["admin", "doctor"]);

  const pgClient = await pool.connect();
  try {

    // 2. Validate input schemas
    const validated = visitInsertSchema.safeParse(data);
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    // Start Transaction
    await pgClient.query("BEGIN");

    // 3. Insert visit details in visits table
    const visitInsertRes = await pgClient.query(`
      INSERT INTO public.visits (
        patient_id, doctor_id, chief_complaint, ear_findings, nose_findings,
        throat_findings, other_findings, diagnosis, procedure_done, advice,
        follow_up_date, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
      ) RETURNING id
    `, [
      patientId,
      staff.id,
      validated.data.chiefComplaint || null,
      validated.data.earFindings || null,
      validated.data.noseFindings || null,
      validated.data.throatFindings || null,
      validated.data.otherFindings || null,
      validated.data.diagnosis || null,
      validated.data.procedureDone || null,
      validated.data.advice || null,
      validated.data.followUpDate || null,
      staff.id
    ]);

    const newVisitId = visitInsertRes.rows[0]?.id;
    if (!newVisitId) {
      throw new Error("Failed to insert visit record");
    }

    // 4. If medicines are prescribed, insert the prescription parent and item records
    const medicines = validated.data.medicines || [];
    if (medicines.length > 0) {
      const rxInsertRes = await pgClient.query(`
        INSERT INTO public.prescriptions (visit_id, patient_id, notes, created_by)
        VALUES ($1, $2, $3, $4) RETURNING id
      `, [newVisitId, patientId, validated.data.prescriptionNotes || null, staff.id]);

      const newRxId = rxInsertRes.rows[0]?.id;
      if (!newRxId) {
        throw new Error("Failed to insert prescription record");
      }

      // Insert prescription items sequentially
      for (let index = 0; index < medicines.length; index++) {
        const med = medicines[index];
        await pgClient.query(`
          INSERT INTO public.prescription_items (
            prescription_id, drug_name, dosage, frequency, duration, instructions, sort_order
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          newRxId,
          med.drugName,
          med.dosage || null,
          med.frequency || null,
          med.duration || null,
          med.instructions || null,
          index
        ]);
      }
    }

    // Commit Transaction
    await pgClient.query("COMMIT");

    // 5. Append secure log entry to immutable audit log (non-blocking, run outside transaction block)
    await writeAuditLog(
      staff.id,
      "visit.create",
      "visits",
      newVisitId,
      {
        diagnosis: validated.data.diagnosis || "No diagnosis logged",
      }
    );

    if (medicines.length > 0) {
      await writeAuditLog(
        staff.id,
        "prescription.create",
        "prescriptions",
        newVisitId,
        {
          items_count: medicines.length
        }
      );
    }

    // 6. Refresh cached timeline views
    revalidatePath(`/patients/${patientId}`);

    return { success: true, visitId: newVisitId };
  } catch (error: any) {
    console.error("Exception in recordVisit Server Action:", error.message);
    await pgClient.query("ROLLBACK");
    return { success: false, error: error?.message || "Internal server error" };
  } finally {
    pgClient.release();
  }
}

/**
 * Uploads a patient file (PDF or Image) to local disk storage and logs its metadata in Postgres.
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
    const visitIdRaw = formData.get("visitId") as string;
    const visitId = visitIdRaw && visitIdRaw !== "none" ? visitIdRaw : null;

    if (!file || file.size === 0) {
      return { success: false, error: "No file was selected for upload" };
    }

    if (!category) {
      return { success: false, error: "Please select a valid report category" };
    }

    // Validate report categories
    const validCategories = ["report", "scan", "audiometry", "prescription", "observation", "other"];
    if (!validCategories.includes(category)) {
      return { success: false, error: "Invalid report category specified" };
    }

    // Observation images are clinical content: doctors and admins only, always tied to a visit
    if (category === "observation") {
      if (staff.role !== "admin" && staff.role !== "doctor") {
        return { success: false, error: "Forbidden: Only doctors and admins can add observation images" };
      }
      if (!visitId || !file.type.startsWith("image/")) {
        return { success: false, error: "Observation images must be image files linked to a consultation" };
      }
    }

    // Validate visitId format if provided
    if (visitId) {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(visitId)) {
        return { success: false, error: "Invalid consultation ID format" };
      }
    }

    // 3. Save file locally using core filesystem utility
    const localUploadResult = await saveFileLocal(file, patientId);
    if (!localUploadResult.success || !localUploadResult.relativePath) {
      return { success: false, error: localUploadResult.error || "Filesystem write failed" };
    }

    // 4. Insert file details in the patient_files table
    let newFileRecordId = "";
    try {
      const insertRes = await query(`
        INSERT INTO public.patient_files (
          patient_id, visit_id, storage_path, file_name, mime_type, category, file_size, uploaded_by
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8
        ) RETURNING id
      `, [
        patientId,
        visitId,
        localUploadResult.relativePath,
        localUploadResult.fileName,
        localUploadResult.mimeType,
        category,
        localUploadResult.fileSize,
        staff.id
      ]);

      newFileRecordId = insertRes.rows[0]?.id;
    } catch (dbError: any) {
      console.error("Database patient_files insert error, rolling back local file:", dbError.message);
      // Delete local file to prevent orphaned disk bytes
      await deleteFileLocal(localUploadResult.relativePath);
      return { success: false, error: `Database save failed: ${dbError.message}` };
    }

    // 5. Append secure log entry to immutable audit log table
    await writeAuditLog(
      staff.id,
      "file.upload",
      "patient_files",
      newFileRecordId,
      {
        file_name: file.name,
        category: category,
        file_size: file.size,
        visit_id: visitId
      }
    );

    // 6. Refresh the patient details timeline view
    revalidatePath(`/patients/${patientId}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in uploadPatientFile Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Permanently deletes a patient diagnostic file from disk and database.
 * Securely restricts access to Admins or the original file uploader.
 */
export async function deletePatientFile(
  fileId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Enforce active staff session
    const staff = await requireStaff();

    // 2. Fetch file record to verify existence and permissions
    const fileRes = await query("SELECT * FROM public.patient_files WHERE id = $1", [fileId]);
    if (fileRes.rows.length === 0) {
      return { success: false, error: "File not found or already deleted" };
    }

    const file = fileRes.rows[0];

    // 3. Authorization gate: Admin or Uploader
    if (staff.role !== "admin" && file.uploaded_by !== staff.id) {
      return { success: false, error: "Forbidden: Only admins or the original uploader can delete reports" };
    }

    // 4. Delete storage file on disk
    const diskDeleted = await deleteFileLocal(file.storage_path);
    if (!diskDeleted) {
      console.warn(`Local file disk deletion failed or was not found on path: ${file.storage_path}`);
    }

    // 5. Delete database record
    await query("DELETE FROM public.patient_files WHERE id = $1", [fileId]);

    // 6. Log audit event
    await writeAuditLog(
      staff.id,
      "file.delete",
      "patient_files",
      fileId,
      {
        file_name: file.file_name,
        category: file.category
      }
    );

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

    // 2. Fetch visit record to extract patient ID for page revalidation
    const visitRes = await query("SELECT patient_id, diagnosis FROM public.visits WHERE id = $1", [visitId]);
    if (visitRes.rows.length === 0) {
      return { success: false, error: "Clinical encounter not found or already deleted" };
    }

    const visit = visitRes.rows[0];

    // 3. Delete visit row (cascades to prescriptions/items)
    await query("DELETE FROM public.visits WHERE id = $1", [visitId]);

    // 4. Log audit event
    await writeAuditLog(
      staff.id,
      "visit.delete",
      "visits",
      visitId,
      {
        diagnosis: visit.diagnosis || "No diagnosis logged"
      }
    );

    // 5. Refresh timeline view
    revalidatePath(`/patients/${visit.patient_id}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in deleteVisit Server Action:", error.message);
    return { success: false, error: error?.message || "Internal server error" };
  }
}

/**
 * Updates an existing clinical encounter visit details and adjusts prescription medications list.
 * Securely restricts access to Doctors and Admins.
 */
export async function updateVisit(
  visitId: string,
  data: VisitInsertInput
): Promise<{ success: boolean; error?: string }> {
  // 1. Enforce active Doctor or Admin session
  const staff = await requireRole(["admin", "doctor"]);

  const pgClient = await pool.connect();
  try {

    // 2. Validate input schemas
    const validated = visitInsertSchema.safeParse(data);
    if (!validated.success) {
      return { 
        success: false, 
        error: validated.error.issues.map(e => e.message).join(", ") 
      };
    }

    // Start Transaction
    await pgClient.query("BEGIN");

    // 3. Fetch visit to check patient ID
    const visitRes = await pgClient.query("SELECT patient_id FROM public.visits WHERE id = $1", [visitId]);
    if (visitRes.rows.length === 0) {
      throw new Error("Clinical encounter not found");
    }
    const visit = visitRes.rows[0];

    // 4. Update visit details in visits table
    await pgClient.query(`
      UPDATE public.visits SET 
        chief_complaint = $1, 
        ear_findings = $2, 
        nose_findings = $3, 
        throat_findings = $4, 
        other_findings = $5, 
        diagnosis = $6, 
        procedure_done = $7, 
        advice = $8, 
        follow_up_date = $9, 
        updated_at = NOW()
      WHERE id = $10
    `, [
      validated.data.chiefComplaint || null,
      validated.data.earFindings || null,
      validated.data.noseFindings || null,
      validated.data.throatFindings || null,
      validated.data.otherFindings || null,
      validated.data.diagnosis || null,
      validated.data.procedureDone || null,
      validated.data.advice || null,
      validated.data.followUpDate || null,
      visitId
    ]);

    // 5. Manage Prescription & medicines items list
    const medicines = validated.data.medicines || [];
    
    // Check if prescription row currently exists
    const currentRxRes = await pgClient.query("SELECT id FROM public.prescriptions WHERE visit_id = $1", [visitId]);
    const currentRx = currentRxRes.rows[0];

    if (currentRx) {
      if (medicines.length === 0) {
        // Delete parent prescription (cascades to delete items)
        await pgClient.query("DELETE FROM public.prescriptions WHERE id = $1", [currentRx.id]);
      } else {
        // Update prescription notes
        await pgClient.query(
          "UPDATE public.prescriptions SET notes = $1 WHERE id = $2",
          [validated.data.prescriptionNotes || null, currentRx.id]
        );

        // Delete previous items list
        await pgClient.query("DELETE FROM public.prescription_items WHERE prescription_id = $1", [currentRx.id]);

        // Re-insert updated items with sequential sort_order indexes
        for (let index = 0; index < medicines.length; index++) {
          const med = medicines[index];
          await pgClient.query(`
            INSERT INTO public.prescription_items (
              prescription_id, drug_name, dosage, frequency, duration, instructions, sort_order
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [
            currentRx.id,
            med.drugName,
            med.dosage || null,
            med.frequency || null,
            med.duration || null,
            med.instructions || null,
            index
          ]);
        }
      }
    } else if (medicines.length > 0) {
      // Create a brand new prescription if not previously existing
      const newRxRes = await pgClient.query(`
        INSERT INTO public.prescriptions (visit_id, patient_id, notes, created_by)
        VALUES ($1, $2, $3, $4) RETURNING id
      `, [visitId, visit.patient_id, validated.data.prescriptionNotes || null, staff.id]);

      const newRxId = newRxRes.rows[0]?.id;
      if (!newRxId) {
        throw new Error("Failed to insert prescription record");
      }

      for (let index = 0; index < medicines.length; index++) {
        const med = medicines[index];
        await pgClient.query(`
          INSERT INTO public.prescription_items (
            prescription_id, drug_name, dosage, frequency, duration, instructions, sort_order
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
          newRxId,
          med.drugName,
          med.dosage || null,
          med.frequency || null,
          med.duration || null,
          med.instructions || null,
          index
        ]);
      }
    }

    // Commit Transaction
    await pgClient.query("COMMIT");

    // 6. Log audit event
    await writeAuditLog(
      staff.id,
      "visit.update",
      "visits",
      visitId,
      {
        diagnosis: validated.data.diagnosis || "No diagnosis logged"
      }
    );

    // 7. Refresh timeline view
    revalidatePath(`/patients/${visit.patient_id}`);

    return { success: true };
  } catch (error: any) {
    console.error("Exception in updateVisit Server Action:", error.message);
    await pgClient.query("ROLLBACK");
    return { success: false, error: error?.message || "Internal server error" };
  } finally {
    pgClient.release();
  }
}
