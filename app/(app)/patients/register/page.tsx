import { requireStaff } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PatientRegisterForm } from "@/app/(app)/patients/register/register-form";

export const metadata = {
  title: "Register New Patient | ENT Clinic Silchar",
  description: "Register incoming clinic patient demographics in compliance with the DPDP Act 2023.",
};

export default async function RegisterPatientPage() {
  // 1. Enforce authenticated active clinic staff
  const staff = await requireStaff();

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs">
        <div className="flex items-center gap-6">
          <Link 
            href="/patients" 
            className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors group"
          >
            <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-sm font-bold tracking-wide">Back to Search</span>
          </Link>
          
          <div className="h-4 w-px bg-[#E2E8F0]"></div>
          
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans">
              Patient Intake Registry
            </h2>
            <span className="text-xs text-[#0D9488] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-mono uppercase">
              {staff.role} Panel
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
      <main className="flex-1 p-8 max-w-4xl w-full mx-auto space-y-8 animate-fade-in">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] font-sans">
            Register New Patient File
          </h1>
          <p className="text-sm text-[#64748B]">
            Log patient demographic profiles and emergency contacts. Records are processed under strict clinical confidentiality.
          </p>
        </div>

        <PatientRegisterForm staff={staff} />
      </main>
    </div>
  );
}
