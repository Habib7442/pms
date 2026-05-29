import { UserButton } from "@clerk/nextjs";
import { getCurrentStaff } from "@/lib/auth";
import { 
  Activity, 
  Search, 
  UserPlus, 
  FileText, 
  ShieldAlert,
  Users,
  Database,
  ArrowUpRight
} from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const staff = await getCurrentStaff();
  
  if (!staff) {
    return null;
  }

  // Donezo-inspired quick metrics dashboard widgets
  const stats = [
    {
      id: "patients",
      name: "Total Patients",
      value: "24",
      icon: Users,
      change: "Increased from last month",
      color: "bg-[#0d766e] text-white border-[rgba(13,118,110,0.15)]", // Filled Clinical Emerald
      iconColor: "text-[rgba(255,255,255,0.85)]",
      textColor: "text-white",
      mutedText: "text-teal-100",
    },
    {
      id: "visits",
      name: "Total Visits",
      value: "10",
      icon: FileText,
      change: "Increased from last week",
      color: "bg-white text-slate-800 border-[#e2e8f0]",
      iconColor: "text-slate-400 border-[#e2e8f0]",
      textColor: "text-slate-800",
      mutedText: "text-slate-500",
    },
    {
      id: "doctors",
      name: "Active Staff",
      value: "4",
      icon: Activity,
      change: "2 Doctors, 2 Receptionists",
      color: "bg-white text-slate-800 border-[#e2e8f0]",
      iconColor: "text-slate-400 border-[#e2e8f0]",
      textColor: "text-slate-800",
      mutedText: "text-slate-500",
    },
    {
      id: "pending",
      name: "Uploaded Files",
      value: "12",
      icon: Database,
      change: "Reports & audiograms",
      color: "bg-white text-slate-800 border-[#e2e8f0]",
      iconColor: "text-slate-400 border-[#e2e8f0]",
      textColor: "text-slate-800",
      mutedText: "text-slate-500",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#f8fafc] text-slate-800">
      {/* Top Header Panel */}
      <header className="flex h-16 items-center justify-between px-8 border-b border-[#e2e8f0] bg-white sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight text-slate-800 font-sans">
            Dashboard
          </h2>
          <span className="text-xs text-slate-400 font-medium px-2 py-0.5 rounded-full bg-slate-100 font-mono">
            {staff.role.toUpperCase()} WORKSPACE
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col text-right hidden sm:flex">
            <span className="text-xs font-bold text-slate-700">{staff.full_name}</span>
            <span className="text-[10px] text-[#0d766e] uppercase tracking-wider font-mono font-bold">
              {staff.role}
            </span>
          </div>
          <UserButton 
            appearance={{
              elements: {
                userButtonAvatarBox: "h-9 w-9 border border-[#e2e8f0] hover:scale-102 transition-transform"
              }
            }} 
          />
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
                    stat.id === "patients" ? "border-teal-400 bg-teal-600/10" : "border-slate-100 bg-slate-50"
                  }`}>
                    <ArrowUpRight className={`h-4 w-4 ${stat.id === "patients" ? "text-white" : "text-slate-400"}`} />
                  </div>
                </div>

                <div className="mt-2">
                  <h3 className={`text-5xl font-extrabold tracking-tight ${stat.textColor} font-mono`}>
                    {stat.value}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-2">
                    <div className={`h-4 w-4 rounded-full flex items-center justify-center ${
                      stat.id === "patients" ? "bg-teal-600/20 text-teal-100" : "bg-teal-50 text-[#0d766e]"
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
          <div className="group p-8 rounded-2xl bg-white border border-[#e2e8f0] hover:border-[#0d766e]/30 transition-all duration-300 flex flex-col justify-between shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-105 transition-transform duration-200">
                <Search className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Fuzzy Patient Search</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Lookup returning patient files instantly by name, mobile number, or registration ID. Highly indexed for sub-second retrieval.
              </p>
            </div>
            <Link 
              href="/patients"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-xl bg-[#f8fafc] border border-[#e2e8f0] hover:border-[#0d766e]/30 hover:bg-slate-50 text-sm font-bold tracking-wide transition-all text-slate-600 cursor-pointer"
            >
              Open Search Hub
            </Link>
          </div>

          {/* Action 2: Register New Patient */}
          <div className="group p-8 rounded-2xl bg-white border border-[#e2e8f0] hover:border-[#0d766e]/30 transition-all duration-300 flex flex-col justify-between shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0d766e] group-hover:scale-105 transition-transform duration-200">
                <UserPlus className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Patient Registry</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Log demographic profiles, emergency contacts, and record patient consent in compliance with the Digital Personal Data Protection Act 2023.
              </p>
            </div>
            <Link 
              href="/patients/new"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-xl bg-[#0d766e] hover:bg-[#115e59] text-sm font-bold tracking-wide transition-all text-white cursor-pointer"
            >
              Register Patient
            </Link>
          </div>

          {/* Action 3: Administrative Control (Only for Admin) */}
          <div className="group p-8 rounded-2xl bg-white border border-[#e2e8f0] hover:border-red-100 transition-all duration-300 flex flex-col justify-between relative overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            {staff.role !== "admin" && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 p-8 text-center transition-all duration-300">
                <ShieldAlert className="h-9 w-9 text-slate-400 mb-2.5" />
                <h4 className="font-bold text-slate-700 text-sm">Access Gated</h4>
                <p className="text-slate-400 text-xs mt-1 max-w-[200px] leading-relaxed">
                  Only administrators can access staff accounts and view database audit records.
                </p>
              </div>
            )}
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 group-hover:scale-105 transition-transform duration-200">
                <Users className="h-5.5 w-5.5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Staff & Logs Admin</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Invite clinic team members, configure system permissions, manage status states, and monitor strict read-only audit log histories.
              </p>
            </div>
            <Link 
              href="/admin/staff"
              className="mt-8 inline-flex items-center justify-center h-11 w-full rounded-xl bg-[#f8fafc] border border-[#e2e8f0] hover:border-red-500/20 hover:bg-slate-50 text-sm font-bold tracking-wide transition-all text-slate-600 cursor-pointer"
            >
              Control Panel
            </Link>
          </div>

        </section>

      </main>
    </div>
  );
}
