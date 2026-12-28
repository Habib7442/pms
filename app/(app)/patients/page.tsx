import { requireStaff } from "@/lib/auth";
import { getRecentPatients } from "@/actions/patients";
import { PatientsSearchClient } from "./search-client";
import { DEMO_MODE } from "@/lib/demo/config";
import { DemoPatientSearch } from "@/components/demo/demo-pages";

export const metadata = {
  title: "Patient Search | ENT Clinic Silchar",
  description: "Instant patient demographics retrieval and clinical files lookup.",
};

export default async function PatientsPage() {
  // 1. Ensure authenticated active clinic staff
  const staff = await requireStaff();

  // 2. Pre-fetch initial recent patients on the server
  const recentResult = DEMO_MODE ? { success: true, data: [] } : await getRecentPatients();
  const initialPatients = recentResult.success ? (recentResult.data ?? []) : [];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans">
            Patient Search
          </h2>
          <span className="text-xs text-[#0D9488] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-mono uppercase">
            {staff.role} Workspace
          </span>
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
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8">
        {DEMO_MODE ? (
          <DemoPatientSearch staff={staff} />
        ) : (
          <PatientsSearchClient initialPatients={initialPatients} staff={staff} />
        )}
      </main>
    </div>
  );
}
