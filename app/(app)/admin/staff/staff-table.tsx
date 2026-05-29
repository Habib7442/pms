"use client";

import { useState } from "react";
import { toggleStaffStatus, updateStaffRole } from "@/actions/admin";
import { ShieldCheck, UserX, UserCheck, Loader2 } from "lucide-react";
import { DbStaff } from "@/lib/auth";

interface StaffTableProps {
  initialStaff: DbStaff[];
  currentAdminId: string;
}

export function StaffTable({ initialStaff, currentAdminId }: StaffTableProps) {
  const [staffList, setStaffList] = useState<DbStaff[]>(initialStaff);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRoleChange = async (staffId: string, newRole: "admin" | "doctor" | "receptionist") => {
    setUpdatingRoleId(staffId);
    setError(null);

    try {
      const res = await updateStaffRole(staffId, newRole);
      
      if (!res.success) {
        setError(res.error || "Failed to update staff role.");
      } else {
        // Update local state
        setStaffList((prev) =>
          prev.map((s) => (s.id === staffId ? { ...s, role: newRole } : s))
        );
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleToggleStatus = async (staffId: string, currentStatus: boolean) => {
    setTogglingId(staffId);
    setError(null);

    try {
      const res = await toggleStaffStatus(staffId, !currentStatus);
      
      if (!res.success) {
        setError(res.error || "Failed to modify account status.");
      } else {
        // Update local state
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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-950/20 border border-violet-500/20 text-xs font-bold font-sans text-violet-400">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
            <span>Admin</span>
          </span>
        );
      case "doctor":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/20 border border-emerald-500/20 text-xs font-bold font-sans text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Doctor</span>
          </span>
        );
      case "receptionist":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-950/20 border border-blue-500/20 text-xs font-bold font-sans text-blue-400">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            <span>Receptionist</span>
          </span>
        );
    }
  };

  const renderRoleSelector = (staff: DbStaff, isSelf: boolean, isCurrentlyUpdating: boolean) => {
    if (isSelf) {
      return getRoleBadge(staff.role);
    }

    const getSelectClass = (role: string) => {
      const base = "text-xs font-bold font-sans rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#8b5cf6]/40 cursor-pointer disabled:opacity-50 transition-all border appearance-none pr-8 relative bg-no-repeat bg-[right_0.75rem_center] bg-[length:0.75em_0.75em] ";
      switch (role) {
        case "admin":
          return base + "bg-violet-950/20 border-violet-500/20 text-violet-400";
        case "doctor":
          return base + "bg-emerald-950/20 border-emerald-500/20 text-emerald-400";
        case "receptionist":
        default:
          return base + "bg-blue-950/20 border-blue-500/20 text-blue-400";
      }
    };

    const arrowSvg = `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23a1a1aa' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E`;

    return (
      <div className="relative inline-flex items-center gap-2">
        <select
          value={staff.role}
          onChange={(e) => handleRoleChange(staff.id, e.target.value as any)}
          disabled={isCurrentlyUpdating || togglingId === staff.id}
          style={{ backgroundImage: `url("${arrowSvg}")` }}
          className={getSelectClass(staff.role)}
        >
          <option value="receptionist" className="bg-[#070b12] text-blue-400 font-bold font-sans">
            Receptionist
          </option>
          <option value="doctor" className="bg-[#070b12] text-emerald-400 font-bold font-sans">
            Doctor
          </option>
          <option value="admin" className="bg-[#070b12] text-violet-400 font-bold font-sans">
            Admin
          </option>
        </select>
        {isCurrentlyUpdating && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8b5cf6] absolute right-[-24px]" />
        )}
      </div>
    );
  };

  return (
    <div className="bg-[#070b12] rounded-2xl border border-[#151f33] overflow-hidden shadow-2xl">
      {error && (
        <div className="p-4 bg-red-950/20 border-b border-red-500/20 text-xs text-red-400 leading-relaxed font-semibold">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#0b1220] border-b border-[#151f33]">
              <th className="p-5 text-xs font-bold text-zinc-500 uppercase tracking-wider">Name</th>
              <th className="p-5 text-xs font-bold text-zinc-500 uppercase tracking-wider">Email</th>
              <th className="p-5 text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</th>
              <th className="p-5 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
              <th className="p-5 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#151f33]">
            {staffList.map((staff) => {
              const isSelf = staff.id === currentAdminId;
              const isCurrentlyToggling = togglingId === staff.id;

              return (
                <tr key={staff.id} className="hover:bg-[#121c30]/40 transition-colors">
                  {/* Name */}
                  <td className="p-5 text-sm font-semibold text-zinc-100">
                    <div className="flex flex-col">
                      <span>{staff.full_name}</span>
                      {isSelf && (
                        <span className="text-[10px] text-zinc-500 font-mono mt-0.5 uppercase tracking-wide">
                          (You)
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Email */}
                  <td className="p-5 text-sm text-zinc-400 font-mono">
                    {staff.email || "No email configured"}
                  </td>

                  {/* Role */}
                  <td className="p-5">
                    {renderRoleSelector(staff, isSelf, updatingRoleId === staff.id)}
                  </td>

                  {/* Status */}
                  <td className="p-5">
                    {staff.is_active ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-950/20 border border-green-500/20 text-[10px] font-bold text-green-400 uppercase tracking-wide font-mono">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950/20 border border-red-500/20 text-[10px] font-bold text-red-400 uppercase tracking-wide font-mono">
                        Suspended
                      </span>
                    )}
                  </td>

                  {/* Action Toggles */}
                  <td className="p-5 text-right">
                    {isSelf ? (
                      <span className="text-xs text-zinc-500 font-medium select-none">
                        Admin Protected
                      </span>
                    ) : (
                      <button
                        onClick={() => handleToggleStatus(staff.id, staff.is_active)}
                        disabled={isCurrentlyToggling}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-[0_1px_2px_rgba(0,0,0,0.01)] cursor-pointer border ${
                          staff.is_active
                            ? "bg-red-950/20 border-red-500/20 text-red-400 hover:bg-red-900/30"
                            : "bg-green-950/20 border-green-500/20 text-green-400 hover:bg-green-900/30"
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
