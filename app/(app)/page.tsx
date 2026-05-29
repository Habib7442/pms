import { UserButton } from "@clerk/nextjs";
import { getCurrentStaff } from "@/lib/auth";
import { 
  Activity, 
  Search, 
  UserPlus, 
  FileText, 
  ShieldAlert,
  Users,
  Database
} from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const staff = await getCurrentStaff();
  
  if (!staff) {
    return null;
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100">
      {/* Top Navigation */}
      <header className="flex h-16 items-center justify-between px-6 border-b border-[#121c30] bg-[#070b12] sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-[rgba(20,184,166,0.1)] border border-[rgba(20,184,166,0.15)]">
            <Activity className="h-5 w-5 text-[#14b8a6]" />
          </div>
          <span className="font-semibold tracking-wider text-sm font-sans uppercase">
            ENT Clinic Silchar
          </span>
          <span className="h-4 w-px bg-[#151f33]" />
          <span className="text-xs text-zinc-500 font-mono">PMS v1.0</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col text-right hidden sm:flex">
            <span className="text-xs font-semibold text-zinc-200">{staff.full_name}</span>
            <span className="text-[10px] text-[#14b8a6] uppercase tracking-wider font-mono">
              {staff.role}
            </span>
          </div>
          <UserButton 
            appearance={{
              elements: {
                userButtonAvatarBox: "h-9 w-9 border border-[#151f33] hover:scale-105 transition-transform"
              }
            }} 
          />
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-8">
        
        {/* Welcome Section */}
        <section className="p-8 rounded-2xl bg-gradient-to-br from-[#070b12] to-[#04060a] border border-[#121c30] relative overflow-hidden">
          <div className="absolute top-[-30%] right-[-10%] w-[50%] h-[150%] rounded-full bg-[radial-gradient(circle,rgba(20,184,166,0.03)_0%,rgba(0,0,0,0)_70%)]" />
          <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div>
              <p className="text-xs text-[#14b8a6] uppercase tracking-widest font-mono font-bold mb-1">
                Workspace Dashboard
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-white mb-2">
                Welcome back, {staff.full_name.split(" ")[0]}
              </h2>
              <p className="text-zinc-400 max-w-xl text-sm leading-relaxed">
                You are currently signed in as an active <span className="text-zinc-200 font-semibold">{staff.role}</span>. The database RLS policies are actively enforcing your specific access permissions.
              </p>
            </div>
            
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0b1220] border border-[#151f33] text-xs font-mono text-zinc-400">
              <Database className="h-3.5 w-3.5 text-[#14b8a6]" />
              <span>RLS Status: </span>
              <span className="text-[#14b8a6] font-bold uppercase">Locked</span>
            </div>
          </div>
        </section>

        {/* Core Actions Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Action 1: Search Patient Database */}
          <div className="group p-6 rounded-xl bg-[#070b12] border border-[#121c30] hover:border-[#14b8a6]/40 hover:bg-[#070b12]/80 transition-all duration-300 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-10 w-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                <Search className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white">Fuzzy Patient Search</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Instantly lookup clinical records by patient name, contact number, or registration ID.
              </p>
            </div>
            <Link 
              href="/patients"
              className="mt-6 inline-flex items-center justify-center h-10 w-full rounded-lg bg-[#0b1220] border border-[#151f33] hover:border-indigo-500/40 hover:bg-[#121c30] text-sm font-semibold transition-all text-zinc-300"
            >
              Open Search Hub
            </Link>
          </div>

          {/* Action 2: Register New Patient */}
          <div className="group p-6 rounded-xl bg-[#070b12] border border-[#121c30] hover:border-[#14b8a6]/40 hover:bg-[#070b12]/80 transition-all duration-300 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-10 w-10 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-[#14b8a6] group-hover:scale-110 transition-transform">
                <UserPlus className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white">Patient Registry</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Log demographic profiles and generate year-resettable sequential registration IDs.
              </p>
            </div>
            <Link 
              href="/patients/new"
              className="mt-6 inline-flex items-center justify-center h-10 w-full rounded-lg bg-[#0b1220] border border-[#151f33] hover:border-teal-500/40 hover:bg-[#121c30] text-sm font-semibold transition-all text-zinc-300"
            >
              Register Patient
            </Link>
          </div>

          {/* Action 3: Administrative Control (Only for Admin) */}
          <div className="group p-6 rounded-xl bg-[#070b12] border border-[#121c30] hover:border-red-500/20 transition-all duration-300 flex flex-col justify-between relative overflow-hidden">
            {staff.role !== "admin" && (
              <div className="absolute inset-0 bg-[#04060a]/80 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 p-6 text-center">
                <ShieldAlert className="h-8 w-8 text-zinc-600 mb-2" />
                <h4 className="font-bold text-zinc-400 text-sm">Access Gated</h4>
                <p className="text-zinc-600 text-xs mt-1 max-w-[200px]">
                  Only administrators can access staff accounts and audit log history.
                </p>
              </div>
            )}
            <div className="space-y-4">
              <div className="h-10 w-10 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 group-hover:scale-110 transition-transform">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white">Staff & Logs Admin</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Invite team members, manage account states, and monitor database audit trails.
              </p>
            </div>
            <Link 
              href="/admin/staff"
              className="mt-6 inline-flex items-center justify-center h-10 w-full rounded-lg bg-[#0b1220] border border-[#151f33] hover:border-red-500/40 hover:bg-[#121c30] text-sm font-semibold transition-all text-zinc-300"
            >
              Control Panel
            </Link>
          </div>

        </section>

        {/* System Status Metrics */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#070b12] border border-[#121c30] flex items-center gap-4">
            <div className="h-8 w-8 rounded bg-zinc-800/30 flex items-center justify-center text-zinc-400">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-zinc-500">Database Engine</p>
              <p className="text-sm font-mono font-bold text-zinc-300">Postgres 17</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#070b12] border border-[#121c30] flex items-center gap-4">
            <div className="h-8 w-8 rounded bg-zinc-800/30 flex items-center justify-center text-zinc-400">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-zinc-500">File Storage</p>
              <p className="text-sm font-mono font-bold text-zinc-300">Private Bucket</p>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
