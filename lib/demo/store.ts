import { DEMO_STAFF_ID } from "./config";

const STORAGE_KEY = "pms-demo";
const CHANGE_EVENT = "pms-demo-change";

export interface DemoVisit {
  id: string;
  patient_id: string;
  visit_date: string;
  chief_complaint: string | null;
  ear_findings: string | null;
  nose_findings: string | null;
  throat_findings: string | null;
  other_findings: string | null;
  diagnosis: string | null;
  procedure_done: string | null;
  advice: string | null;
  follow_up_date: string | null;
  doctor: { full_name: string };
  prescriptions: {
    id: string;
    notes: string | null;
    prescription_items: {
      id: string;
      drug_name: string;
      dosage: string | null;
      frequency: string | null;
      duration: string | null;
      instructions: string | null;
    }[];
  }[];
}

export interface DemoFile {
  id: string;
  patient_id: string;
  visit_id: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  category: string;
  file_size: number;
  created_at: string;
  uploaded_by: string;
  uploader: { full_name: string };
  data_url: string;
}

export interface DemoPatient {
  id: string;
  registration_no: string;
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
}

export interface DemoData {
  lastRegistration: number;
  patients: DemoPatient[];
  visits: DemoVisit[]; // newest first
  files: DemoFile[]; // newest first
}

/** Fictional records, so the demo does not open on empty screens. */
function sampleData(): DemoData {
  const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
  const year = new Date().getFullYear();
  const patient = (n: number, days: number, fields: Partial<DemoPatient>): DemoPatient => ({
    id: `00000000-0000-4000-8000-00000000010${n}`,
    registration_no: `ENT-${year}-000${n}`,
    full_name: "",
    phone: null,
    sex: null,
    date_of_birth: null,
    age_years: null,
    address: "Silchar, Assam",
    guardian_name: null,
    emergency_contact: null,
    blood_group: null,
    allergies: null,
    admin_notes: null,
    created_at: daysAgo(days),
    updated_at: daysAgo(days),
    ...fields,
  });
  const patients = [
    patient(3, 0, { full_name: "Sample Patient Three", sex: "female", age_years: 8 }),
    patient(2, 2, { full_name: "Sample Patient Two", sex: "female", age_years: 42, blood_group: "O+" }),
    patient(1, 5, { full_name: "Sample Patient One", sex: "male", age_years: 34, allergies: "Penicillin" }),
  ];
  const visit = (n: number, patientId: string, days: number, fields: Partial<DemoVisit>): DemoVisit => ({
    id: `00000000-0000-4000-8000-00000000020${n}`,
    patient_id: patientId,
    visit_date: daysAgo(days),
    chief_complaint: null,
    ear_findings: null,
    nose_findings: null,
    throat_findings: null,
    other_findings: null,
    diagnosis: null,
    procedure_done: null,
    advice: null,
    follow_up_date: null,
    doctor: { full_name: "Demo Doctor" },
    prescriptions: [],
    ...fields,
  });
  return {
    lastRegistration: 3,
    patients,
    visits: [
      visit(2, patients[1].id, 2, {
        chief_complaint: "Blocked nose for two weeks",
        nose_findings: "Deviated septum to the left, pale turbinates",
        diagnosis: "Allergic rhinitis",
        advice: "Avoid dust and smoke",
      }),
      visit(1, patients[2].id, 5, {
        chief_complaint: "Right ear pain, reduced hearing",
        ear_findings: "Right tympanic membrane red and bulging",
        diagnosis: "Acute otitis media (right)",
        advice: "Keep the ear dry",
        follow_up_date: daysAgo(-7).slice(0, 10),
        prescriptions: [
          {
            id: "sample-rx",
            notes: null,
            prescription_items: [
              {
                id: "sample-item",
                drug_name: "Paracetamol",
                dosage: "500 mg",
                frequency: "1-0-1",
                duration: "3 days",
                instructions: "After food",
              },
            ],
          },
        ],
      }),
    ],
    files: [],
  };
}

/** Raw JSON snapshot; it only changes when the data does, as useSyncExternalStore requires. */
export function readSnapshot(): string {
  let raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    raw = JSON.stringify(sampleData());
    localStorage.setItem(STORAGE_KEY, raw);
  }
  return raw;
}

export function readData(): DemoData {
  return JSON.parse(readSnapshot()) as DemoData;
}

/** Throws a readable error when the browser's storage limit (about 5 MB) is reached. */
export function writeData(data: DemoData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error("The demo's browser storage is full. Delete some files or reset the demo.");
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function resetData(): void {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribe(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function patientDetail(data: DemoData, id: string) {
  const patient = data.patients.find((p) => p.id === id);
  if (!patient) return null;
  return {
    ...patient,
    creator: { full_name: "Demo Doctor" },
    visits: data.visits.filter((v) => v.patient_id === id),
    patient_files: data.files.filter((f) => f.patient_id === id),
  };
}

export function searchResults(data: DemoData, query = "") {
  const term = query.trim().toLowerCase();
  return data.patients
    .filter((p) => [p.full_name, p.phone, p.registration_no].some((v) => v?.toLowerCase().includes(term)) )
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((p) => ({
      ...p,
      last_visit_date: data.visits.find((v) => v.patient_id === p.id)?.visit_date ?? null,
    }));
}

export { DEMO_STAFF_ID };
