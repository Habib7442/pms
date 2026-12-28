import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";
import { StaffTable } from "./staff-table";
import { Users, ShieldAlert, Activity, UserCheck } from "lucide-react";
import { DbStaff } from "@/lib/auth";
import { DEMO_MODE } from "@/lib/demo/config";

export default async function AdminStaffPage() {
  // 1. Strict Server-Side Access Control (Admin only)
  const admin = await requireRole(["admin"]);

  // 2. Fetch all staff members from the local database pool
  let staffList: DbStaff[] = [];
  let errorMsg = null;
  if (DEMO_MODE) {
    staffList = [admin];
  } else try {
    const res = await query(`
      SELECT id, email, full_name, role, is_active, created_at, updated_at 
      FROM public.staff 
      ORDER BY is_active DESC, role ASC, full_name ASC
    `);
    staffList = res.rows as DbStaff[];
  } catch (err: any) {
    errorMsg = err.message || "Failed to retrieve staff database entries.";
  }

  if (errorMsg) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6 bg-white border border-[#E2E8F0] rounded-2xl m-8 shadow-sm">
        <ShieldAlert className="h-10 w-10 text-[#DC2626] mb-2" />
        <h4 className="font-bold text-[#0F172A] text-lg">Failed to load Staff Directory</h4>
        <p className="text-[#64748B] text-xs mt-1 max-w-sm">
          {errorMsg}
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
      change: "Mirrored from local database",
      color: "bg-teal-600 text-white border-teal-500 shadow-md shadow-teal-600/10",
      textColor: "text-white",
      mutedText: "text-teal-100",
    },
    {
      id: "doctors",
      name: "Active Doctors",
      value: activeDoctors.toString(),
      icon: Activity,
      change: "Dr. Consultant & Dr. Owner",
      color: "bg-white text-[#334155] border-[#E2E8F0]",
      textColor: "text-[#0F172A]",
      mutedText: "text-[#64748B]",
    },
    {
      id: "receptionists",
      name: "Active Receptionists",
      value: activeReceptionists.toString(),
      icon: UserCheck,
      change: "Front desk personnel",
      color: "bg-white text-[#334155] border-[#E2E8F0]",
      textColor: "text-[#0F172A]",
      mutedText: "text-[#64748B]",
    },
    {
      id: "suspended",
      name: "Suspended Accounts",
      value: suspendedStaff.toString(),
      icon: ShieldAlert,
      change: "Blocked from accessing system",
      color: "bg-white text-[#334155] border-[#E2E8F0]",
      textColor: "text-[#0F172A]",
      mutedText: "text-[#64748B]",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans">
            Staff Directory
          </h2>
          <span className="text-xs text-[#0D9488] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDFA] border border-[#CCFBF1] font-mono uppercase">
            ADMIN PANEL
          </span>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col text-right hidden sm:flex gap-1">
            <span className="text-xs font-bold text-[#0F172A]">{admin.full_name}</span>
            <span className="text-[10px] text-[#0D9488] uppercase tracking-wider font-mono font-bold">
              {admin.role}
            </span>
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-7xl w-full mx-auto space-y-8 animate-fade-in">
        
        {/* Actions bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] font-sans">
              Manage Access Permissions
            </h1>
            <p className="text-sm text-[#64748B] mt-1 max-w-xl">
              Manage clinic employee roles, assign permissions, and revoke application database authorization states dynamically.
            </p>
          </div>
        </div>

        {/* Donezo KPI Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div 
                key={stat.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between h-40 shadow-xs transition-all duration-300 ${stat.color}`}
              >
                <span className={`text-xs font-bold uppercase tracking-wider ${stat.mutedText}`}>
                  {stat.name}
                </span>

                <div className="mt-2">
                  <h3 className={`text-4xl font-extrabold tracking-tight ${stat.textColor} font-mono`}>
                    {stat.value}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Icon className={`h-3.5 w-3.5 ${stat.id === "total" ? "text-teal-200" : "text-[#64748B]"}`} />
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
