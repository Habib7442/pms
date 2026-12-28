"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { DbStaff } from "@/lib/auth";
import { DemoData, patientDetail, readSnapshot, resetData, searchResults, subscribe } from "@/lib/demo/store";
import { PatientsSearchClient } from "@/app/(app)/patients/search-client";
import { PatientProfileClient } from "@/app/(app)/patients/[id]/patient-profile-client";
import { PatientEditForm } from "@/app/(app)/patients/[id]/edit/edit-form";
import { PatientUploadForm } from "@/app/(app)/patients/[id]/upload/upload-form";
import { NewVisitForm } from "@/app/(app)/patients/[id]/visit/new/visit-form";
import { EditVisitForm } from "@/app/(app)/patients/[id]/visit/[visitId]/edit/edit-form";

/** Demo data from local storage; null on the server and during hydration. */
function useDemoData(): DemoData | null {
  const raw = useSyncExternalStore(subscribe, readSnapshot, () => null);
  return useMemo(() => (raw === null ? null : (JSON.parse(raw) as DemoData)), [raw]);
}

export function DemoBanner() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2 bg-amber-50 border-b border-amber-200 text-xs font-semibold text-amber-900">
      <span>Demo version. Records stay in this browser only. Do not enter real patient details.</span>
      <button
        type="button"
        onClick={() => {
          if (window.confirm("Reset the demo? This deletes everything entered in this browser.")) resetData();
        }}
        className="underline cursor-pointer"
      >
        Reset demo
      </button>
    </div>
  );
}

export function DemoCount({ kind }: { kind: "patients" | "visits" | "files" }) {
  return <>{useDemoData()?.[kind].length ?? 0}</>;
}

export function DemoPatientSearch({ staff }: { staff: DbStaff }) {
  const data = useDemoData();
  const patients = useMemo(() => (data ? searchResults(data).slice(0, 20) : []), [data]);
  return data && <PatientsSearchClient initialPatients={patients} staff={staff} />;
}

const VIEWS = {
  profile: "Clinical File",
  edit: "Edit Details",
  upload: "Upload File",
  "new-visit": "New Visit",
  "edit-visit": "Edit Visit",
};

interface DemoPatientPageProps {
  view: keyof typeof VIEWS;
  id: string;
  staff: DbStaff;
  visitId?: string;
}

export function DemoPatientPage({ view, id, staff, visitId }: DemoPatientPageProps) {
  const data = useDemoData();
  if (!data) return null;

  const patient = patientDetail(data, id);
  const visit = patient?.visits.find((v) => v.id === visitId);
  const isMissing = !patient || (view === "edit-visit" && !visit);
  const isProfile = view === "profile" || isMissing;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="h-20 border-b border-[#E2E8F0] sticky top-0 z-50 flex items-center gap-6 px-6 shadow-xs flex-shrink-0">
        <Link
          href={isProfile ? "/patients" : `/patients/${id}`}
          className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
          <span className="text-sm font-bold tracking-wide">{isProfile ? "Back to Search" : "Back to Profile"}</span>
        </Link>
        <h2 className="text-xl font-bold tracking-tight text-[#0F172A] truncate">
          {isMissing ? "Record not found" : patient.full_name}
        </h2>
        <span className="text-xs text-primary font-bold px-2.5 py-0.5 rounded-full bg-accent border border-[#CCFBF1] font-mono uppercase flex-shrink-0">
          {VIEWS[view]}
        </span>
      </header>
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto">
        {isMissing ? (
          <p className="text-sm">This record does not exist in this browser&apos;s demo data.</p>
        ) : (
          <>
            {view === "profile" && <PatientProfileClient patient={patient} staff={staff} />}
            {view === "edit" && <PatientEditForm patient={patient} staff={staff} />}
            {view === "upload" && <PatientUploadForm patient={patient} staff={staff} initialVisitId={visitId} />}
            {view === "new-visit" && <NewVisitForm patient={patient} staff={staff} />}
            {view === "edit-visit" && <EditVisitForm patient={patient} visit={visit} staff={staff} />}
          </>
        )}
      </main>
    </div>
  );
}
