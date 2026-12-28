import { requireStaff } from "@/lib/auth";
import { getPatientDetail } from "@/actions/patients";
import Link from "next/link";
import { DEMO_MODE } from "@/lib/demo/config";
import { DemoPatientPage } from "@/components/demo/demo-pages";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { PatientProfileClient } from "./patient-profile-client";

export const metadata = {
  title: "Patient Clinical File | ENT Clinic Silchar",
  description: "Comprehensive medical timeline, visits histories, prescriptions, and private reports.",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PatientDetailPage({ params }: PageProps) {
  // 1. Ensure active staff authentication
  const staff = await requireStaff();
  
  // Resolve route dynamic params
  const { id } = await params;

  if (DEMO_MODE) return <DemoPatientPage view="profile" id={id} staff={staff} />;

  // 2. Fetch full structured clinical and demographic record
  const result = await getPatientDetail(id);

  if (!result.success || !result.data) {
    return (
      <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
        {/* Top Header Panel */}
        <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs flex-shrink-0">
          <div className="flex items-center gap-6">
            <Link 
              href="/patients" 
              className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors group"
            >
              <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-sm font-bold tracking-wide leading-none">Back to Search</span>
            </Link>
            
            <div className="h-4 w-px bg-[#E2E8F0]"></div>
            
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans leading-none">
                Patient File
              </h2>
              <span className="text-xs text-[#DC2626] font-bold px-2.5 py-0.5 rounded-full bg-[#FEF2F2] border border-[#FEF2F2]/20 font-mono uppercase leading-none">
                Not Found
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex flex-col text-right hidden sm:flex gap-1.5">
              <span className="text-xs font-bold text-[#0F172A] leading-none">{staff.full_name}</span>
              <span className="text-[10px] text-[#0D9488] uppercase tracking-wider font-mono font-bold leading-none">
                {staff.role}
              </span>
            </div>
          </div>
        </header>

        {/* Main Panel Content */}
        <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8 animate-fade-in flex flex-col items-center justify-center">
          <div className="w-full max-w-md flex flex-col items-center justify-center text-center p-8 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm space-y-5">
            <div className="h-12 w-12 rounded-xl bg-[#FEF2F2] border border-[#FEF2F2]/20 flex items-center justify-center text-[#DC2626]">
              <ShieldAlert className="h-6 w-6 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-[#0F172A] text-lg">Patient File Not Found</h4>
              <p className="text-[#64748B] text-xs max-w-xs leading-relaxed">
                {result.error || "The requested patient record could not be found or has been deleted."}
              </p>
            </div>
            <Link 
              href="/patients" 
              className="inline-flex items-center justify-center h-10 px-6 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-sm font-semibold text-white transition-all cursor-pointer shadow-xs"
            >
              <span>Return to Search</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const patient = result.data;

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs flex-shrink-0">
        <div className="flex items-center gap-6">
          <Link 
            href="/patients" 
            className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors group"
          >
            <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-sm font-bold tracking-wide leading-none">Back to Search</span>
          </Link>
          
          <div className="h-4 w-px bg-[#E2E8F0]"></div>
          
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans truncate max-w-[200px] leading-none" title={patient.full_name}>
              {patient.full_name}
            </h2>
            <span className="text-xs text-[#0D9488] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-mono uppercase leading-none">
              Clinical File
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col text-right hidden sm:flex gap-1.5">
            <span className="text-xs font-bold text-[#0F172A] leading-none">{staff.full_name}</span>
            <span className="text-[10px] text-[#0D9488] uppercase tracking-wider font-mono font-bold leading-none">
              {staff.role}
            </span>
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8 animate-fade-in">
        <PatientProfileClient patient={patient} staff={staff} />
      </main>
    </div>
  );
}
