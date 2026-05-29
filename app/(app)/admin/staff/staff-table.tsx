"use client";

import { useState } from "react";
import { toggleStaffStatus } from "@/actions/admin";
import { ShieldCheck, UserX, UserCheck, Loader2 } from "lucide-react";
import { DbStaff } from "@/lib/auth";

interface StaffTableProps {
  initialStaff: DbStaff[];
  currentAdminId: string;
}

export function StaffTable({ initialStaff, currentAdminId }: StaffTableProps) {
  const [staffList, setStaffList] = useState<DbStaff[]>(initialStaff);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleToggleStatus = async (staffId: string, currentStatus: boolean) => {
    setTogglingId(staffId);
    setError(null);

    try {
      const res = await toggleStaffStatus(staffId, !currentStatus);
      
      if (!res.success) {
        setError(res.error || "Failed to modify account status.");
      } else {
        // Update local state state
        setStaffList((prev) =>
          prev.map((s) => (s.id === staffId ? { ...s, is_active: !currentStatus } : s))
        );
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setTogglingId(null);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-xs font-bold font-sans text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </span>
        );
      case "doctor":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-xs font-bold font-sans text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Doctor</span>
          </span>
        );
      case "receptionist":
        default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-100 text-xs font-bold font-sans text-teal-700">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
            <span>Receptionist</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e2e8f0] overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
      {error && (
        <div className="p-4 bg-red-50 border-b border-red-100 text-xs text-red-600 leading-relaxed font-semibold">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#e2e8f0]">
              <th className="p-5 text-xs font-bold text-slate-500 uppercase tracking-wider">Name</th>
              <th className="p-5 text-xs font-bold text-slate-500 uppercase tracking-wider">Email</th>
              <th className="p-5 text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
              <th className="p-5 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="p-5 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]">
            {staffList.map((staff) => {
              const isSelf = staff.id === currentAdminId;
              const isCurrentlyToggling = togglingId === staff.id;

              return (
                <tr key={staff.id} className="hover:bg-slate-50/40 transition-colors">
                  {/* Name */}
                  <td className="p-5 text-sm font-semibold text-slate-800">
                    <div className="flex flex-col">
                      <span>{staff.full_name}</span>
                      {isSelf && (
                        <span className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase tracking-wide">
                          (You)
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Email */}
                  <td className="p-5 text-sm text-slate-500 font-mono">
                    {staff.email || "No email configured"}
                  </td>

                  {/* Role */}
                  <td className="p-5">
                    {getRoleBadge(staff.role)}
                  </td>

                  {/* Status */}
                  <td className="p-5">
                    {staff.is_active ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 border border-green-100 text-[10px] font-bold text-green-700 uppercase tracking-wide font-mono">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 border border-red-100 text-[10px] font-bold text-red-700 uppercase tracking-wide font-mono">
                        Suspended
                      </span>
                    )}
                  </td>

                  {/* Action Toggles */}
                  <td className="p-5 text-right">
                    {isSelf ? (
                      <span className="text-xs text-slate-400 font-medium select-none">
                        Admin Protected
                      </span>
                    ) : (
                      <button
                        onClick={() => handleToggleStatus(staff.id, staff.is_active)}
                        disabled={isCurrentlyToggling}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-[0_1px_2px_rgba(0,0,0,0.01)] cursor-pointer border ${
                          staff.is_active
                            ? "bg-red-50 border-red-100 text-red-600 hover:bg-red-100/50"
                            : "bg-green-50 border-green-100 text-green-700 hover:bg-green-100/50"
                        } disabled:opacity-50`}
                      >
                        {isCurrentlyToggling ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : staff.is_active ? (
                          <UserX className="h-3.5 w-3.5" />
                        ) : (
                          <UserCheck className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isCurrentlyToggling
                            ? "Saving..."
                            : staff.is_active
                            ? "Suspend"
                            : "Activate"}
                        </span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
