import { requireStaff } from "@/lib/auth";
import { getRecentPatients } from "@/actions/patients";
import { UserButton } from "@clerk/nextjs";
import { PatientsSearchClient } from "./search-client";

export const metadata = {
  title: "Fuzzy Patient Search | ENT Clinic Silchar",
  description: "Instant typo-tolerant patient demographics retrieval and clinical files lookup.",
};

export default async function PatientsPage() {
  // 1. Ensure authenticated active clinic staff
  const staff = await requireStaff();

  // 2. Pre-fetch initial recent patients on the server
  const recentResult = await getRecentPatients();
  const initialPatients = recentResult.success ? (recentResult.data ?? []) : [];

  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#151f33] bg-[#070b12] sticky top-0 z-50 flex items-center">
        <div className="max-w-7xl w-full mx-auto px-8 py-[13px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-zinc-100 font-sans">
              Patient Search
            </h2>
            <span className="text-xs text-violet-400 font-medium px-2 py-0.5 rounded-full bg-violet-950/30 border border-violet-500/20 font-mono uppercase">
              {staff.role} Workspace
            </span>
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
        <PatientsSearchClient initialPatients={initialPatients} staff={staff} />
      </main>
    </div>
  );
}
