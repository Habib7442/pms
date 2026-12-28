import { getCurrentStaff } from "@/lib/auth";
import { query } from "@/lib/db";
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
import { DEMO_MODE } from "@/lib/demo/config";
import { DemoCount } from "@/components/demo/demo-pages";

export default async function DashboardPage() {
  const staff = await getCurrentStaff();
  
  if (!staff) {
    return null;
  }

  // Fetch real-time count metrics from local database pool
  let patientsCount = 0;
  let visitsCount = 0;
  let staffCount = 0;
  let filesCount = 0;

  if (DEMO_MODE) {
    staffCount = 1;
  } else try {
    const [patientsRes, visitsRes, staffRes, filesRes] = await Promise.all([
      query("SELECT COUNT(*) as count FROM public.patients"),
      query("SELECT COUNT(*) as count FROM public.visits"),
      query("SELECT COUNT(*) as count FROM public.staff WHERE is_active = true"),
      query("SELECT COUNT(*) as count FROM public.patient_files")
    ]);

    patientsCount = parseInt(patientsRes.rows[0]?.count || "0", 10);
    visitsCount = parseInt(visitsRes.rows[0]?.count || "0", 10);
    staffCount = parseInt(staffRes.rows[0]?.count || "0", 10);
    filesCount = parseInt(filesRes.rows[0]?.count || "0", 10);
  } catch (err) {
    console.error("Failed to query dashboard counts:", err);
  }

  // Premium Clinical Color Palette widgets
  const stats = [
    {
      id: "patients",
      name: "Total Patients",
      value: DEMO_MODE ? <DemoCount kind="patients" /> : patientsCount,
      icon: Users,
      change: "Active clinic directory",
      color: "bg-gradient-to-br from-[#0D9488] to-[#0f766e] text-white border-transparent shadow-md shadow-teal-900/10 hover:shadow-lg hover:shadow-teal-900/20", 
      arrowBorderClass: "border-teal-400 bg-teal-500/25",
      arrowIconClass: "text-white",
      iconContainerClass: "bg-teal-500/30 text-teal-100",
      textColor: "text-white",
      mutedText: "text-teal-50/90",
    },
    {
      id: "visits",
      name: "Total Visits",
      value: DEMO_MODE ? <DemoCount kind="visits" /> : visitsCount,
      icon: FileText,
      change: "Recorded encounters",
      color: "bg-gradient-to-br from-[#4F46E5] to-[#4338CA] text-white border-transparent shadow-md shadow-indigo-900/10 hover:shadow-lg hover:shadow-indigo-900/20",
      arrowBorderClass: "border-indigo-400 bg-indigo-500/25",
      arrowIconClass: "text-white",
      iconContainerClass: "bg-indigo-500/30 text-indigo-100",
      textColor: "text-white",
      mutedText: "text-indigo-50/90",
    },
    {
      id: "doctors",
      name: "Active Staff",
      value: staffCount,
      icon: Activity,
      change: "Doctors, receptionists, & admins",
      color: "bg-gradient-to-br from-[#D97706] to-[#B45309] text-white border-transparent shadow-md shadow-amber-900/10 hover:shadow-lg hover:shadow-amber-900/20",
      arrowBorderClass: "border-amber-400 bg-amber-500/25",
      arrowIconClass: "text-white",
      iconContainerClass: "bg-amber-500/30 text-amber-100",
      textColor: "text-white",
      mutedText: "text-amber-50/90",
    },
    {
      id: "pending",
      name: "Uploaded Files",
      value: DEMO_MODE ? <DemoCount kind="files" /> : filesCount,
      icon: Database,
      change: "Reports & audiograms",
      color: "bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] text-white border-transparent shadow-md shadow-purple-900/10 hover:shadow-lg hover:shadow-purple-900/20",
      arrowBorderClass: "border-purple-400 bg-purple-500/25",
      arrowIconClass: "text-white",
      iconContainerClass: "bg-purple-500/30 text-purple-100",
      textColor: "text-white",
      mutedText: "text-purple-50/90",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs flex-shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans leading-none">
            Dashboard
          </h2>
          <span className="text-xs text-[#0D9488] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-mono uppercase leading-none">
            {staff.role} WORKSPACE
          </span>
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

      {/* Workspace Panel */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8 animate-fade-in">
        
        {/* Metrics Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between h-44 shadow-xs transition-all duration-300 transform hover:-translate-y-1 ${stat.color}`}
              >
                <div className="flex justify-between items-start">
                  <span className={`text-xs font-bold uppercase tracking-wider ${stat.mutedText}`}>
                    {stat.name}
                  </span>
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center border ${stat.arrowBorderClass}`}>
                    <ArrowUpRight className={`h-4 w-4 ${stat.arrowIconClass}`} />
                  </div>
                </div>

                <div className="mt-2">
                  <h3 className={`text-5xl font-extrabold tracking-tight ${stat.textColor} font-mono`}>
                    {stat.value}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-2">
                    <div className={`h-4 w-4 rounded-full flex items-center justify-center ${stat.iconContainerClass}`}>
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
          <div className="group p-8 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0D9488]/30 transition-all duration-300 flex flex-col justify-between shadow-xs">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0D9488] group-hover:scale-105 transition-transform duration-200">
                <Search className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">Patient Search</h3>
              <p className="text-[#64748B] text-sm leading-relaxed">
                Lookup returning patient files instantly by name, mobile number, or registration ID. Highly indexed for sub-second retrieval.
              </p>
            </div>
            <Link 
              href="/patients"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488]/30 hover:bg-[#F1F5F9] text-sm font-bold tracking-wide transition-all text-[#334155] cursor-pointer shadow-2xs"
            >
              Open Search Hub
            </Link>
          </div>

          {/* Action 2: Register New Patient */}
          <div className="group p-8 rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0D9488]/30 transition-all duration-300 flex flex-col justify-between shadow-xs">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0D9488] group-hover:scale-105 transition-transform duration-200">
                <UserPlus className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">Patient Registry</h3>
              <p className="text-[#64748B] text-sm leading-relaxed">
                Log demographic profiles, emergency contacts, and record patient consent in compliance with the Digital Personal Data Protection Act 2023.
              </p>
            </div>
            <Link 
              href="/patients/register"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-sm font-bold tracking-wide transition-all text-white cursor-pointer shadow-xs"
            >
              Register Patient
            </Link>
          </div>

          {/* Action 3: Administrative Control (Only for Admin) */}
          <div className="group p-8 rounded-2xl bg-white border border-[#E2E8F0] hover:border-red-500/20 transition-all duration-300 flex flex-col justify-between relative overflow-hidden shadow-xs">
            {staff.role !== "admin" && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 p-8 text-center transition-all duration-300">
                <ShieldAlert className="h-9 w-9 text-[#94A3B8] mb-2.5" />
                <h4 className="font-bold text-[#334155] text-sm">Access Gated</h4>
                <p className="text-[#94A3B8] text-xs mt-1 max-w-[200px] leading-relaxed">
                  Only administrators can access staff accounts and view database audit records.
                </p>
              </div>
            )}
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 group-hover:scale-105 transition-transform duration-200">
                <Users className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">Staff & Logs Admin</h3>
              <p className="text-[#64748B] text-sm leading-relaxed">
                Invite clinic team members, configure system permissions, manage status states, and monitor strict read-only audit log histories.
              </p>
            </div>
            <Link 
              href="/admin/staff"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] hover:border-red-500/30 hover:bg-[#F1F5F9] text-sm font-bold tracking-wide transition-all text-[#334155] cursor-pointer shadow-2xs"
            >
              Control Panel
            </Link>
          </div>

        </section>

        {/* Role Capabilities & Scope of Practice Panel */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-8 relative overflow-hidden shadow-xs">
          <div className="absolute top-[-50%] right-[-20%] w-[350px] h-[350px] rounded-full bg-teal-600/[0.02] blur-3xl pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#E2E8F0] pb-6 mb-6">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#0D9488]" />
                Clinician Authorization Scope
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Security boundaries and active compliance rules enforced under Indian DPDP Act 2023.
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488]">
              ACTIVE ROLE: {staff.role.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            {/* Admin scope */}
            <div className={`p-5 rounded-xl border transition-all duration-300 ${
              staff.role === "admin" 
                ? "bg-violet-50/30 border-violet-200 text-[#334155]" 
                : "bg-slate-50/50 border-[#E2E8F0] text-[#64748B] opacity-60"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  staff.role === "admin" ? "bg-violet-100 text-violet-700" : "bg-slate-200 text-[#64748B]"
                }`}>
                  A
                </div>
                <h4 className="font-bold text-[#0F172A]">Administrator Scope</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-violet-600 font-bold">✓</span>
                  <span>Full database audit log visibility</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-600 font-bold">✓</span>
                  <span>Invite new doctors & receptionists</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-violet-600 font-bold">✓</span>
                  <span>Suspend & activate staff directory</span>
                </li>
              </ul>
            </div>

            {/* Doctor scope */}
            <div className={`p-5 rounded-xl border transition-all duration-300 ${
              staff.role === "doctor" 
                ? "bg-teal-50/30 border-teal-200 text-[#334155]" 
                : "bg-slate-50/50 border-[#E2E8F0] text-[#64748B] opacity-60"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  staff.role === "doctor" ? "bg-teal-100 text-teal-700" : "bg-slate-200 text-[#64748B]"
                }`}>
                  D
                </div>
                <h4 className="font-bold text-[#0F172A]">Doctor/Clinician Scope</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-[#0D9488] font-bold">✓</span>
                  <span>Conduct clinical examinations (Ear, Nose, Throat)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#0D9488] font-bold">✓</span>
                  <span>Prescribe medicines & issue clinical orders</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 font-bold">✗</span>
                  <span>No authorization to invite or deactivate staff</span>
                </li>
              </ul>
            </div>

            {/* Receptionist scope */}
            <div className={`p-5 rounded-xl border transition-all duration-300 ${
              staff.role === "receptionist" 
                ? "bg-slate-50 border-slate-300 text-[#334155]" 
                : "bg-slate-50/50 border-[#E2E8F0] text-[#64748B] opacity-60"
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  staff.role === "receptionist" ? "bg-slate-300 text-slate-700" : "bg-slate-200 text-[#64748B]"
                }`}>
                  R
                </div>
                <h4 className="font-bold text-[#0F172A]">Receptionist Scope</h4>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-slate-600 font-bold">✓</span>
                  <span>Patient search & record intake</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-slate-600 font-bold">✓</span>
                  <span>Emergency contact & consent capture</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 font-bold">✗</span>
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
