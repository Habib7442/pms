import { UserButton } from "@clerk/nextjs";
import { getCurrentStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { 
  Activity, 
  Search, 
  UserPlus, 
  FileText, 
  ShieldAlert,
  Users,
  Database,
  ArrowUpRight,
  ShieldCheck
} from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const staff = await getCurrentStaff();
  
  if (!staff) {
    return null;
  }

  const adminClient = createAdminClient();

  // Fetch real-time count metrics from Supabase database
  const [patientsRes, visitsRes, staffRes, filesRes] = await Promise.all([
    adminClient.from("patients").select("*", { count: "exact", head: true }),
    adminClient.from("visits").select("*", { count: "exact", head: true }),
    adminClient.from("staff").select("*", { count: "exact", head: true }).eq("is_active", true),
    adminClient.from("patient_files").select("*", { count: "exact", head: true })
  ]);

  const patientsCount = patientsRes.count ?? 0;
  const visitsCount = visitsRes.count ?? 0;
  const staffCount = staffRes.count ?? 0;
  const filesCount = filesRes.count ?? 0;

  // Premium Clinical Dark Violet Theme widgets
  const stats = [
    {
      id: "patients",
      name: "Total Patients",
      value: patientsCount.toString(),
      icon: Users,
      change: "Increased from last month",
      color: "bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] text-white border-[rgba(139,92,246,0.15)] shadow-[0_0_20px_rgba(139,92,246,0.15)]", // Filled Violet Purple
      iconColor: "text-[rgba(255,255,255,0.85)]",
      textColor: "text-white",
      mutedText: "text-violet-100",
    },
    {
      id: "visits",
      name: "Total Visits",
      value: visitsCount.toString(),
      icon: FileText,
      change: "Increased from last week",
      color: "bg-[#070b12] text-zinc-100 border-[#151f33]",
      iconColor: "text-zinc-500 border-[#151f33]",
      textColor: "text-zinc-100",
      mutedText: "text-zinc-400",
    },
    {
      id: "doctors",
      name: "Active Staff",
      value: staffCount.toString(),
      icon: Activity,
      change: "Doctors, receptionists, & admins",
      color: "bg-[#070b12] text-zinc-100 border-[#151f33]",
      iconColor: "text-zinc-500 border-[#151f33]",
      textColor: "text-zinc-100",
      mutedText: "text-zinc-400",
    },
    {
      id: "pending",
      name: "Uploaded Files",
      value: filesCount.toString(),
      icon: Database,
      change: "Reports & audiograms",
      color: "bg-[#070b12] text-zinc-100 border-[#151f33]",
      iconColor: "text-zinc-500 border-[#151f33]",
      textColor: "text-zinc-100",
      mutedText: "text-zinc-400",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#151f33] bg-[#070b12] sticky top-0 z-50 flex items-center">
        <div className="max-w-7xl w-full mx-auto px-8 py-[13px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-zinc-100 font-sans">
              Dashboard
            </h2>
            <span className="text-xs text-violet-400 font-medium px-2 py-0.5 rounded-full bg-violet-950/30 border border-violet-500/20 font-mono">
              {staff.role.toUpperCase()} WORKSPACE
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

      {/* Workspace Panel */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8">
        
        {/* Donezo-style Metrics Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between h-44 shadow-[0_2px_4px_rgba(0,0,0,0.01)] transition-all duration-300 ${stat.color}`}
              >
                <div className="flex justify-between items-start">
                  <span className={`text-xs font-bold uppercase tracking-wider ${stat.mutedText}`}>
                    {stat.name}
                  </span>
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center border ${
                    stat.id === "patients" ? "border-violet-400 bg-violet-600/25" : "border-[#151f33] bg-[#0b1220]"
                  }`}>
                    <ArrowUpRight className={`h-4 w-4 ${stat.id === "patients" ? "text-white" : "text-zinc-500"}`} />
                  </div>
                </div>

                <div className="mt-2">
                  <h3 className={`text-5xl font-extrabold tracking-tight ${stat.textColor} font-mono`}>
                    {stat.value}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-2">
                    <div className={`h-4 w-4 rounded-full flex items-center justify-center ${
                      stat.id === "patients" ? "bg-violet-600/30 text-violet-100" : "bg-violet-950/20 text-[#8b5cf6]"
                    }`}>
                      <Icon className="h-2.5 w-2.5" />
                    </div>
                    <span className={`text-[11px] font-semibold ${stat.mutedText}`}>
                      {stat.change}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Primary Interactive Columns */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Action 1: Search Patient Database */}
          <div className="group p-8 rounded-2xl bg-[#070b12] border border-[#151f33] hover:border-[#8b5cf6]/30 transition-all duration-300 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-violet-950/20 border border-violet-500/20 flex items-center justify-center text-[#8b5cf6] group-hover:scale-105 transition-transform duration-200">
                <Search className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-zinc-100">Fuzzy Patient Search</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Lookup returning patient files instantly by name, mobile number, or registration ID. Highly indexed for sub-second retrieval.
              </p>
            </div>
            <Link 
              href="/patients"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-xl bg-[#0b1220] border border-[#151f33] hover:border-[#8b5cf6]/30 hover:bg-[#121c30]/50 text-sm font-bold tracking-wide transition-all text-zinc-300 cursor-pointer animate-duration-200"
            >
              Open Search Hub
            </Link>
          </div>

          {/* Action 2: Register New Patient */}
          <div className="group p-8 rounded-2xl bg-[#070b12] border border-[#151f33] hover:border-[#8b5cf6]/30 transition-all duration-300 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-violet-950/20 border border-violet-500/20 flex items-center justify-center text-[#8b5cf6] group-hover:scale-105 transition-transform duration-200">
                <UserPlus className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-zinc-100">Patient Registry</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Log demographic profiles, emergency contacts, and record patient consent in compliance with the Digital Personal Data Protection Act 2023.
              </p>
            </div>
            <Link 
              href="/patients/new"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-sm font-bold tracking-wide transition-all text-white cursor-pointer shadow-[0_0_15px_rgba(139,92,246,0.2)] animate-duration-200"
            >
              Register Patient
            </Link>
          </div>

          {/* Action 3: Administrative Control (Only for Admin) */}
          <div className="group p-8 rounded-2xl bg-[#070b12] border border-[#151f33] hover:border-red-500/20 transition-all duration-300 flex flex-col justify-between relative overflow-hidden shadow-2xl">
            {staff.role !== "admin" && (
              <div className="absolute inset-0 bg-[#070b12]/95 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 p-8 text-center transition-all duration-300">
                <ShieldAlert className="h-9 w-9 text-zinc-500 mb-2.5" />
                <h4 className="font-bold text-zinc-300 text-sm">Access Gated</h4>
                <p className="text-zinc-500 text-xs mt-1 max-w-[200px] leading-relaxed">
                  Only administrators can access staff accounts and view database audit records.
                </p>
              </div>
            )}
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-red-950/20 border border-red-500/20 flex items-center justify-center text-red-400 group-hover:scale-105 transition-transform duration-200">
                <Users className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-zinc-100">Staff & Logs Admin</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Invite clinic team members, configure system permissions, manage status states, and monitor strict read-only audit log histories.
              </p>
            </div>
            <Link 
              href="/admin/staff"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-xl bg-[#0b1220] border border-[#151f33] hover:border-red-500/30 hover:bg-[#121c30]/50 text-sm font-bold tracking-wide transition-all text-zinc-300 cursor-pointer animate-duration-200"
            >
              Control Panel
            </Link>
          </div>

        </section>

        {/* Role Capabilities & Scope of Practice Panel */}
        <section className="bg-[#070b12] border border-[#151f33] rounded-2xl p-8 relative overflow-hidden shadow-2xl">
          {/* subtle glow */}
          <div className="absolute top-[-50%] right-[-20%] w-[350px] h-[350px] rounded-full bg-violet-600/[0.03] blur-3xl pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#151f33] pb-6 mb-6">
            <div>
              <h2 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#8b5cf6]" />
                Clinician Authorization Scope
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Security boundaries and active compliance rules enforced under Indian DPDP Act 2023.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-violet-950/40 border border-violet-500/20 text-[#8b5cf6]">
              ACTIVE ROLE: {staff.role.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            {/* Admin scope */}
            <div className={`p-5 rounded-xl border transition-all duration-300 ${
              staff.role === "admin" 
                ? "bg-violet-950/10 border-violet-500/20 text-zinc-200" 
                : "bg-[#0b1220]/40 border-[#151f33] text-zinc-400 opacity-60"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  staff.role === "admin" ? "bg-violet-500/20 text-[#8b5cf6]" : "bg-zinc-800 text-zinc-500"
                }`}>
                  A
                </div>
                <h4 className="font-bold text-zinc-100">Administrator Scope</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-[#8b5cf6] font-bold">✓</span>
                  <span>Full database audit log visibility</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#8b5cf6] font-bold">✓</span>
                  <span>Invite new doctors & receptionists</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#8b5cf6] font-bold">✓</span>
                  <span>Suspend & activate staff directory</span>
                </li>
              </ul>
            </div>

            {/* Doctor scope */}
            <div className={`p-5 rounded-xl border transition-all duration-300 ${
              staff.role === "doctor" 
                ? "bg-emerald-950/10 border-emerald-500/20 text-zinc-200" 
                : "bg-[#0b1220]/40 border-[#151f33] text-zinc-400 opacity-60"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  staff.role === "doctor" ? "bg-emerald-500/20 text-emerald-400" : "bg-zinc-800 text-zinc-500"
                }`}>
                  D
                </div>
                <h4 className="font-bold text-zinc-100">Doctor/Clinician Scope</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>Conduct clinical examinations (Ear, Nose, Throat)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <span>Prescribe medicines & issue clinical orders</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-zinc-500 font-bold">✗</span>
                  <span>No authorization to invite or deactivate staff</span>
                </li>
              </ul>
            </div>

            {/* Receptionist scope */}
            <div className={`p-5 rounded-xl border transition-all duration-300 ${
              staff.role === "receptionist" 
                ? "bg-blue-950/10 border-blue-500/20 text-zinc-200" 
                : "bg-[#0b1220]/40 border-[#151f33] text-zinc-400 opacity-60"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  staff.role === "receptionist" ? "bg-blue-500/20 text-blue-400" : "bg-zinc-800 text-zinc-500"
                }`}>
                  R
                </div>
                <h4 className="font-bold text-zinc-100">Receptionist Scope</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-blue-400 font-bold">✓</span>
                  <span>Fuzzy patient search & record intake</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-400 font-bold">✓</span>
                  <span>Emergency contact & consent capture</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-zinc-500 font-bold">✗</span>
                  <span>Gated from clinical diagnostics & prescriptions</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
