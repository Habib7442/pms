import type { PatientInsertInput, PatientUpdateInput, VisitInsertInput } from "@/lib/validators";
import { DEMO_STAFF_ID, DemoData, DemoVisit, readData, searchResults, writeData } from "./store";

// Browser versions of the server actions, with the same signatures and results.

type Result<T = object> = { success: boolean; error?: string } & Partial<T>;

const MAX_PDF_SIZE = 1024 * 1024; // 1 MB
const MAX_IMAGE_EDGE = 1000; // px

/** Applies a change to the stored data, turning thrown errors into a failed result. */
function update<T extends object>(change: (data: DemoData) => T): Result<T> {
  try {
    const data = readData();
    const result = change(data);
    writeData(data);
    return { success: true, ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Demo storage error";
    return { success: false, error: message } as Result<T>;
  }
}

function patientFields(input: PatientUpdateInput) {
  return {
    full_name: input.fullName,
    phone: input.phone || null,
    sex: input.sex || null,
    date_of_birth: input.dateOfBirth || null,
    age_years: input.ageYears ?? null,
    address: input.address || null,
    guardian_name: input.guardianName || null,
    emergency_contact: input.emergencyContact || null,
    blood_group: input.bloodGroup || null,
    allergies: input.allergies || null,
    admin_notes: input.adminNotes || null,
    updated_at: new Date().toISOString(),
  };
}

function visitFields(input: VisitInsertInput) {
  const medicines = input.medicines ?? [];
  const prescriptions: DemoVisit["prescriptions"] = medicines.length === 0 ? [] : [{
    id: crypto.randomUUID(),
    notes: input.prescriptionNotes || null,
    prescription_items: medicines.map((m) => ({
      id: crypto.randomUUID(),
      drug_name: m.drugName,
      dosage: m.dosage || null,
      frequency: m.frequency || null,
      duration: m.duration || null,
      instructions: m.instructions || null,
    })),
  }];
  return {
    chief_complaint: input.chiefComplaint || null,
    ear_findings: input.earFindings || null,
    nose_findings: input.noseFindings || null,
    throat_findings: input.throatFindings || null,
    other_findings: input.otherFindings || null,
    diagnosis: input.diagnosis || null,
    procedure_done: input.procedureDone || null,
    advice: input.advice || null,
    follow_up_date: input.followUpDate || null,
    prescriptions,
  };
}

export async function searchPatients(query: string) {
  return { success: true, data: searchResults(readData(), query), error: undefined };
}

export async function registerPatient(input: PatientInsertInput) {
  return update((data) => {
    data.lastRegistration += 1;
    const id = crypto.randomUUID();
    const registration_no = `ENT-${new Date().getFullYear()}-${String(data.lastRegistration).padStart(4, "0")}`;
    data.patients.unshift({ id, registration_no, created_at: new Date().toISOString(), ...patientFields(input) });
    return { data: { id, registration_no } };
  });
}

export async function updatePatient(id: string, input: PatientUpdateInput) {
  return update((data) => {
    const patient = data.patients.find((p) => p.id === id);
    if (!patient) throw new Error("Patient record not found");
    Object.assign(patient, patientFields(input));
    return {};
  });
}

export async function recordVisit(patientId: string, input: VisitInsertInput) {
  return update((data) => {
    const visitId = crypto.randomUUID();
    data.visits.unshift({
      id: visitId,
      patient_id: patientId,
      visit_date: new Date().toISOString(),
      doctor: { full_name: "Demo Doctor" },
      ...visitFields(input),
    });
    return { visitId };
  });
}

export async function updateVisit(visitId: string, input: VisitInsertInput) {
  return update((data) => {
    const visit = data.visits.find((v) => v.id === visitId);
    if (!visit) throw new Error("Clinical encounter not found");
    Object.assign(visit, visitFields(input));
    return {};
  });
}

export async function deleteVisit(visitId: string) {
  return update((data) => {
    data.visits = data.visits.filter((v) => v.id !== visitId);
    data.files.forEach((f) => {
      if (f.visit_id === visitId) f.visit_id = null;
    });
    return {};
  });
}

/** Shrinks images so that several fit in the browser's small storage allowance. */
async function shrinkImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot process images.");
  // JPEG has no transparency, so transparent areas would otherwise turn black
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("The file could not be read."));
    reader.readAsDataURL(file);
  });
}

export async function uploadPatientFile(patientId: string, formData: FormData): Promise<Result> {
  const file = formData.get("file") as File;
  const isImage = file.type.startsWith("image/");
  if (!isImage && file.size > MAX_PDF_SIZE) {
    return { success: false, error: "In the demo, PDFs can be up to 1 MB." };
  }
  let dataUrl: string;
  try {
    dataUrl = isImage ? await shrinkImage(file) : await readAsDataUrl(file);
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "The file could not be read." };
  }
  return update((data) => {
    const id = crypto.randomUUID();
    data.files.unshift({
      id,
      patient_id: patientId,
      visit_id: (formData.get("visitId") as string | null) || null,
      storage_path: id,
      file_name: file.name,
      mime_type: isImage ? "image/jpeg" : file.type,
      category: formData.get("category") as string,
      file_size: file.size,
      created_at: new Date().toISOString(),
      uploaded_by: DEMO_STAFF_ID,
      uploader: { full_name: "Demo Doctor" },
      data_url: dataUrl,
    });
    return {};
  });
}

export async function deletePatientFile(fileId: string) {
  return update((data) => {
    data.files = data.files.filter((f) => f.id !== fileId);
    return {};
  });
}

export async function getPatientFileUrl(storagePath: string): Promise<Result<{ url: string }>> {
  const file = readData().files.find((f) => f.storage_path === storagePath);
  if (!file) return { success: false, error: "File record not found" };
  // Browsers refuse to open data: URLs in a new tab, so hand back a blob URL
  const blob = await (await fetch(file.data_url)).blob();
  return { success: true, url: URL.createObjectURL(blob) };
}

// Staff changes only last until the page is reloaded: the staff table keeps them in its own state.
export async function toggleStaffStatus(): Promise<Result> {
  return { success: true };
}

export async function updateStaffRole(): Promise<Result> {
  return { success: true };
}

export async function resetStaffPassword(): Promise<Result> {
  return { success: true };
}

export async function createStaffUser(fullName: string, email: string, role: string) {
  const now = new Date().toISOString();
  return {
    success: true,
    error: undefined,
    data: { id: crypto.randomUUID(), fullName, email, role, createdAt: now, updatedAt: now },
  };
}

export async function updateStaffProfile(): Promise<Result> {
  return { success: false, error: "The profile name cannot be changed in the demo." };
}
