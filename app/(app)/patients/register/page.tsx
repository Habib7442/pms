import { requireStaff } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { PatientRegisterForm } from "@/app/(app)/patients/register/register-form";



export const metadata = {
  title: "Register New Patient | ENT Clinic Silchar",
  description: "Register incoming clinic patient demographics in compliance with the DPDP Act 2023.",
};

export default async function RegisterPatientPage() {
  // 1. Enforce authenticated active clinic staff
  const staff = await requireStaff();

  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#151f33] bg-[#070b12] sticky top-0 z-50 flex items-center">
        <div className="max-w-7xl w-full mx-auto px-8 py-[13px] flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link 
              href="/patients" 
              className="flex items-center gap-2 text-zinc-400 hover:text-zinc-200 transition-colors group"
            >
              <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-sm font-bold tracking-wide">Back to Search</span>
            </Link>
            
            <div className="h-4 w-px bg-[#151f33]"></div>
            
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-zinc-100 font-sans">
                Patient Intake Registry
              </h2>
              <span className="text-xs text-violet-400 font-medium px-2 py-0.5 rounded-full bg-violet-950/30 border border-violet-500/20 font-mono uppercase">
                {staff.role} Panel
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
      <main className="flex-1 p-8 max-w-4xl w-full mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 font-sans">
            Register New Patient File
          </h1>
          <p className="text-sm text-zinc-400">
            Log patient demographic profiles and emergency contacts. Records are processed under strict clinical confidentiality.
          </p>
        </div>

        <PatientRegisterForm staff={staff} />
      </main>
    </div>
  );
}
