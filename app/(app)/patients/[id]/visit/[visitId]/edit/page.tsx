import { requireRole } from "@/lib/auth";
import { getPatientDetail } from "@/actions/patients";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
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

  // 2. Fetch patient profile details
  const result = await getPatientDetail(id);

  if (!result.success || !result.data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-[#070b12] border border-[#151f33] rounded-2xl m-8">
        <ShieldAlert className="h-10 w-10 text-red-500 mb-2 animate-bounce" />
        <h4 className="font-bold text-zinc-100 text-lg">Patient File Not Found</h4>
        <p className="text-zinc-500 text-xs mt-1 max-w-sm">
          {result.error || "The requested patient record could not be found or has been deleted."}
        </p>
        <Link 
          href={`/patients/${id}`} 
          className="mt-4 flex items-center gap-1.5 bg-[#121c30] border border-[#151f33] hover:border-[#8b5cf6]/40 hover:text-zinc-100 text-zinc-300 px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Profile</span>
        </Link>
      </div>
    );
  }

  const patient = result.data;
  
  // Find the specific visit
  const visit = patient.visits?.find((v: any) => v.id === visitId);

  if (!visit) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-[#070b12] border border-[#151f33] rounded-2xl m-8">
        <ShieldAlert className="h-10 w-10 text-red-500 mb-2 animate-bounce" />
        <h4 className="font-bold text-zinc-100 text-lg">Visit Record Not Found</h4>
        <p className="text-zinc-500 text-xs mt-1 max-w-sm">
          The requested clinical encounter record could not be found or has been deleted.
        </p>
        <Link 
          href={`/patients/${id}`} 
          className="mt-4 flex items-center gap-1.5 bg-[#121c30] border border-[#151f33] hover:border-[#8b5cf6]/40 hover:text-zinc-100 text-zinc-300 px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Profile</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#151f33] bg-[#070b12] sticky top-0 z-50 flex items-center">
        <div className="max-w-7xl w-full mx-auto px-8 py-[13px] flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link 
              href={`/patients/${id}`} 
              className="flex items-center gap-2 text-zinc-400 hover:text-zinc-200 transition-colors group"
            >
              <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-sm font-bold tracking-wide">Back to Profile</span>
            </Link>
            
            <div className="h-4 w-px bg-[#151f33]"></div>
            
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-zinc-100 font-sans truncate max-w-[200px]" title={patient.full_name}>
                Edit Visit: {patient.full_name}
              </h2>
              <span className="text-xs text-violet-400 font-medium px-2 py-0.5 rounded-full bg-violet-950/30 border border-violet-500/20 font-mono uppercase">
                {patient.registration_no || "N/A"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex flex-col text-right hidden sm:flex gap-1.5">
              <span className="text-xs font-bold text-zinc-200">{staff.full_name}</span>
              <span className="text-[10px] text-[#8b5cf6] uppercase tracking-wider font-mono font-bold">
                {staff.role}
              </span>
            </div>
            <UserButton 
              appearance={{
                elements: {
                  userButtonAvatarBox: "h-9 w-9 border border-[#151f33] hover:scale-102 transition-transform"
                }
              }} 
            />
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 font-sans">
            Edit Clinical Encounter
          </h1>
          <p className="text-sm text-zinc-400">
            Modify documented diagnostic findings for Ear, Nose, Throat examinations and update prescriptions.
          </p>
        </div>

        <EditVisitForm patient={patient} visit={visit} staff={staff} />
      </main>
    </div>
  );
}
