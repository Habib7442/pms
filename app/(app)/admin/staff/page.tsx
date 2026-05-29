import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { StaffTable } from "./staff-table";
import { InviteModal } from "./invite-modal";
import { Users, ShieldAlert, Activity, UserCheck } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export default async function AdminStaffPage() {
  // 1. Strict Server-Side Access Control (Admin only)
  const admin = await requireRole(["admin"]);

  // 2. Fetch all staff members from the Postgres mirror
  const adminClient = createAdminClient();
  const { data: staffList, error } = await adminClient
    .from("staff")
    .select("*")
    .order("is_active", { ascending: false })
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });

  if (error || !staffList) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-white border border-[#e2e8f0] rounded-2xl m-8">
        <ShieldAlert className="h-10 w-10 text-red-500 mb-2" />
        <h4 className="font-bold text-slate-800 text-lg">Failed to load Staff Directory</h4>
        <p className="text-slate-500 text-xs mt-1 max-w-sm">
          {error?.message || "There was an unexpected error retrieving database entries."}
        </p>
      </div>
    );
  }

  // 3. Calculate statistics for metrics cards
  const totalStaff = staffList.length;
  const activeDoctors = staffList.filter(s => s.role === "doctor" && s.is_active).length;
  const activeReceptionists = staffList.filter(s => s.role === "receptionist" && s.is_active).length;
  const suspendedStaff = staffList.filter(s => !s.is_active).length;

  const stats = [
    {
      id: "total",
      name: "Total Employees",
      value: totalStaff.toString(),
      icon: Users,
      change: "Mirrored from Clerk registry",
      color: "bg-[#0d766e] text-white border-[rgba(13,118,110,0.15)]", // clinical emerald
      textColor: "text-white",
      mutedText: "text-teal-100",
    },
    {
      id: "doctors",
      name: "Active Doctors",
      value: activeDoctors.toString(),
      icon: Activity,
      change: "Dr. Consultant & Dr. Owner",
      color: "bg-white text-slate-800 border-[#e2e8f0]",
      textColor: "text-slate-800",
      mutedText: "text-slate-500",
    },
    {
      id: "receptionists",
      name: "Active Receptionists",
      value: activeReceptionists.toString(),
      icon: UserCheck,
      change: "Front desk personnel",
      color: "bg-white text-slate-800 border-[#e2e8f0]",
      textColor: "text-slate-800",
      mutedText: "text-slate-500",
    },
    {
      id: "suspended",
      name: "Suspended Accounts",
      value: suspendedStaff.toString(),
      icon: ShieldAlert,
      change: "Blocked from accessing system",
      color: "bg-white text-slate-800 border-[#e2e8f0]",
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
            Staff Directory
          </h2>
          <span className="text-xs text-slate-400 font-medium px-2 py-0.5 rounded-full bg-slate-100 font-mono">
            ADMIN PANEL
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col text-right hidden sm:flex">
            <span className="text-xs font-bold text-slate-700">{admin.full_name}</span>
            <span className="text-[10px] text-[#0d766e] uppercase tracking-wider font-mono font-bold">
              {admin.role}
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

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8">
        
        {/* Actions bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-800">
              Manage Access permissions
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-xl">
              Invite clinic employees to create accounts, assign roles, and revoke application database authorization states dynamically.
            </p>
          </div>
          <InviteModal />
        </div>

        {/* Donezo KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between h-40 shadow-[0_2px_4px_rgba(0,0,0,0.01)] transition-all duration-300 ${stat.color}`}
              >
                <span className={`text-xs font-bold uppercase tracking-wider ${stat.mutedText}`}>
                  {stat.name}
                </span>

                <div className="mt-2">
                  <h3 className={`text-4xl font-extrabold tracking-tight ${stat.textColor} font-mono`}>
                    {stat.value}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Icon className={`h-3.5 w-3.5 ${stat.id === "total" ? "text-teal-200" : "text-slate-400"}`} />
                    <span className={`text-[11px] font-semibold ${stat.mutedText}`}>
                      {stat.change}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Staff Table Section */}
        <section>
          <StaffTable initialStaff={staffList} currentAdminId={admin.id} />
        </section>

      </main>
    </div>
  );
}
