import { requireRole } from "@/lib/auth";
import { getPatientDetail } from "@/actions/patients";
import Link from "next/link";
import { DEMO_MODE } from "@/lib/demo/config";
import { DemoPatientPage } from "@/components/demo/demo-pages";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { EditVisitForm } from "./edit-form";

export const metadata = {
  title: "Edit Clinical Visit | ENT Clinic Silchar",
  description: "Modify ear, nose, throat observations and update prescriptions.",
};

interface PageProps {
  params: Promise<{ id: string; visitId: string }>;
}

export default async function EditVisitPage({ params }: PageProps) {
  // 1. Enforce Doctor or Admin access control
  const staff = await requireRole(["admin", "doctor"]);
  
  // Resolve path parameters
  const { id, visitId } = await params;

  if (DEMO_MODE) return <DemoPatientPage view="edit-visit" id={id} staff={staff} visitId={visitId} />;

  // 2. Fetch patient profile details
  const result = await getPatientDetail(id);

  if (!result.success || !result.data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-white border border-[#E2E8F0] rounded-2xl m-8 shadow-sm">
        <ShieldAlert className="h-10 w-10 text-red-500 mb-2 animate-bounce" />
        <h4 className="font-bold text-[#0F172A] text-lg">Patient File Not Found</h4>
        <p className="text-[#64748B] text-xs mt-1 max-w-sm">
          {result.error || "The requested patient record could not be found or has been deleted."}
        </p>
        <Link 
          href="/patients" 
          className="mt-4 flex items-center gap-1.5 bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488]/40 hover:text-[#0F172A] text-[#334155] px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patients</span>
        </Link>
      </div>
    );
  }

  const patient = result.data;
  
  // Find the specific visit
  const visit = patient.visits?.find((v: any) => v.id === visitId);

  if (!visit) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-white border border-[#E2E8F0] rounded-2xl m-8 shadow-sm">
        <ShieldAlert className="h-10 w-10 text-red-500 mb-2 animate-bounce" />
        <h4 className="font-bold text-[#0F172A] text-lg">Visit Record Not Found</h4>
        <p className="text-[#64748B] text-xs mt-1 max-w-sm">
          The requested clinical encounter record could not be found or has been deleted.
        </p>
        <Link 
          href={`/patients/${id}`} 
          className="mt-4 flex items-center gap-1.5 bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488]/40 hover:text-[#0F172A] text-[#334155] px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Profile</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs">
        <div className="flex items-center gap-6">
          <Link 
            href={`/patients/${id}`} 
            className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors group"
          >
            <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-sm font-bold tracking-wide">Back to Profile</span>
          </Link>
          
          <div className="h-4 w-px bg-[#E2E8F0]"></div>
          
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans truncate max-w-[200px]" title={patient.full_name}>
              Edit Visit: {patient.full_name}
            </h2>
            <span className="text-xs text-[#0D9488] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-mono uppercase">
              {patient.registration_no || "N/A"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col text-right hidden sm:flex gap-1">
            <span className="text-xs font-bold text-[#0F172A]">{staff.full_name}</span>
            <span className="text-[10px] text-[#0D9488] uppercase tracking-wider font-mono font-bold">
              {staff.role}
            </span>
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8 animate-fade-in">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] font-sans">
            Edit Clinical Encounter
          </h1>
          <p className="text-sm text-[#64748B]">
            Modify documented diagnostic findings for Ear, Nose, Throat examinations and update prescriptions.
          </p>
        </div>

        <EditVisitForm patient={patient} visit={visit} staff={staff} />
      </main>
    </div>
  );
}
