"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toggleStaffStatus, updateStaffRole, createStaffUser, resetStaffPassword } from "@/lib/client-actions";
import { ShieldCheck, UserX, UserCheck, Loader2, Plus, KeyRound, X, AlertCircle } from "lucide-react";
import { DbStaff } from "@/lib/auth";

interface StaffTableProps {
  initialStaff: DbStaff[];
  currentAdminId: string;
}

export function StaffTable({ initialStaff, currentAdminId }: StaffTableProps) {
  const router = useRouter();
  const [staffList, setStaffList] = useState<DbStaff[]>(initialStaff);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Staff Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addFullName, setAddFullName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState<"admin" | "doctor" | "receptionist">("receptionist");
  const [addPassword, setAddPassword] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [addModalError, setAddModalError] = useState<string | null>(null);

  // Reset Password Modal State
  const [resetStaff, setResetStaff] = useState<DbStaff | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [resetModalError, setResetModalError] = useState<string | null>(null);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  const handleRoleChange = async (staffId: string, newRole: "admin" | "doctor" | "receptionist") => {
    setUpdatingRoleId(staffId);
    setError(null);

    try {
      const res = await updateStaffRole(staffId, newRole);
      
      if (!res.success) {
        setError(res.error || "Failed to update staff role.");
      } else {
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

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setAddModalError(null);

    try {
      const res = await createStaffUser(addFullName, addEmail, addRole, addPassword);
      if (!res.success) {
        setAddModalError(res.error || "Failed to create staff member.");
      } else {
        // Append new staff member to list
        const newStaff: DbStaff = {
          id: res.data.id,
          email: res.data.email,
          full_name: res.data.fullName,
          role: res.data.role,
          is_active: true,
          must_change_password: false,
          created_at: new Date(res.data.createdAt),
          updated_at: new Date(res.data.updatedAt),
        };
        setStaffList((prev) => [newStaff, ...prev]);
        
        // Reset form & close modal
        setAddFullName("");
        setAddEmail("");
        setAddRole("receptionist");
        setAddPassword("");
        setIsAddModalOpen(false);
        router.refresh();
      }
    } catch (err: any) {
      setAddModalError(err?.message || "An unexpected error occurred.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetStaff) return;
    setIsResetting(true);
    setResetModalError(null);
    setResetSuccessMessage(null);

    try {
      const res = await resetStaffPassword(resetStaff.id, resetNewPassword);
      if (!res.success) {
        setResetModalError(res.error || "Failed to reset password.");
      } else {
        setResetSuccessMessage(`Password for ${resetStaff.full_name} has been updated.`);
        setResetNewPassword("");
        setTimeout(() => {
          setResetStaff(null);
          setResetSuccessMessage(null);
        }, 2000);
      }
    } catch (err: any) {
      setResetModalError(err?.message || "An unexpected error occurred.");
    } finally {
      setIsResetting(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-xs font-semibold text-violet-700">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
            <span>Admin</span>
          </span>
        );
      case "doctor":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-xs font-semibold text-teal-700">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
            <span>Doctor</span>
          </span>
        );
      case "receptionist":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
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
      const base = "text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 cursor-pointer disabled:opacity-50 transition-all border appearance-none pr-8 relative bg-no-repeat bg-[right_0.75rem_center] bg-[length:0.75em_0.75em] ";
      switch (role) {
        case "admin":
          return base + "bg-violet-50 border-violet-200 text-violet-700";
        case "doctor":
          return base + "bg-teal-50 border-teal-200 text-teal-700";
        case "receptionist":
        default:
          return base + "bg-slate-50 border-slate-200 text-slate-700";
      }
    };

    const arrowSvg = `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%23475569' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E`;

    return (
      <div className="relative inline-flex items-center gap-2">
        <select
          value={staff.role}
          onChange={(e) => handleRoleChange(staff.id, e.target.value as any)}
          disabled={isCurrentlyUpdating || togglingId === staff.id}
          style={{ backgroundImage: `url("${arrowSvg}")` }}
          className={getSelectClass(staff.role)}
        >
          <option value="receptionist" className="bg-white text-slate-700 font-semibold">
            Receptionist
          </option>
          <option value="doctor" className="bg-white text-teal-700 font-semibold">
            Doctor
          </option>
          <option value="admin" className="bg-white text-violet-700 font-semibold">
            Admin
          </option>
        </select>
        {isCurrentlyUpdating && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0D9488] absolute right-[-24px]" />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Table Actions Bar */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-sm">
        <h3 className="font-bold text-[#0F172A] text-lg">Staff Members</h3>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2 font-medium">
          <AlertCircle className="h-4.5 w-4.5 mt-0.5 text-red-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <th className="p-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">Name</th>
                <th className="p-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">Email</th>
                <th className="p-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">Role</th>
                <th className="p-4 text-xs font-bold text-[#64748B] uppercase tracking-wider">Status</th>
                <th className="p-4 text-xs font-bold text-[#64748B] uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {staffList.map((staff) => {
                const isSelf = staff.id === currentAdminId;
                const isCurrentlyToggling = togglingId === staff.id;

                return (
                  <tr key={staff.id} className="hover:bg-[#F1F5F9]/50 transition-colors">
                    {/* Name */}
                    <td className="p-4 text-sm font-semibold text-[#0F172A]">
                      <div className="flex flex-col">
                        <span>{staff.full_name}</span>
                        {isSelf && (
                          <span className="text-[10px] text-[#64748B] font-mono mt-0.5 uppercase tracking-wide">
                            (You)
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Email */}
                    <td className="p-4 text-sm text-[#334155] font-mono">
                      {staff.email || "No email configured"}
                    </td>

                    {/* Role */}
                    <td className="p-4">
                      {renderRoleSelector(staff, isSelf, updatingRoleId === staff.id)}
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      {staff.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-50 border border-green-200 text-[10px] font-bold text-green-700 uppercase tracking-wide font-mono">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-200 text-[10px] font-bold text-red-700 uppercase tracking-wide font-mono">
                          Suspended
                        </span>
                      )}
                    </td>

                    {/* Action Buttons */}
                    <td className="p-4 text-right">
                      {isSelf ? (
                        <span className="text-xs text-[#94A3B8] font-medium select-none">
                          Admin Protected
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-2 justify-end">
                          {/* Reset Password Button */}
                          <button
                            onClick={() => setResetStaff(staff)}
                            title="Reset password"
                            className="p-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#64748B] transition-colors cursor-pointer"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>

                          {/* Toggle Status Button */}
                          <button
                            onClick={() => handleToggleStatus(staff.id, staff.is_active)}
                            disabled={isCurrentlyToggling}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                              staff.is_active
                                ? "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                                : "bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                            } disabled:opacity-50 cursor-pointer`}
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
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD STAFF USER MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#E2E8F0] overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]">
              <h3 className="font-bold text-[#0F172A] text-lg">Add New Staff Member</h3>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setAddModalError(null);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-[#64748B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-5 space-y-4">
              {addModalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-1.5 font-medium">
                  <AlertCircle className="h-4 w-4 mt-0.5 text-red-600 flex-shrink-0" />
                  <span>{addModalError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Abhishek Ray"
                  value={addFullName}
                  onChange={(e) => setAddFullName(e.target.value)}
                  className="w-full h-11 px-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 focus:border-[#0D9488]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. name@clinic.local"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  className="w-full h-11 px-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 focus:border-[#0D9488]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Clinical Role *</label>
                <select
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value as any)}
                  className="w-full h-11 px-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 focus:border-[#0D9488] cursor-pointer"
                >
                  <option value="receptionist">Receptionist (Front Desk)</option>
                  <option value="doctor">Doctor (Clinical Access)</option>
                  <option value="admin">Admin (System Access)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Temporary Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  className="w-full h-11 px-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 focus:border-[#0D9488]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setAddModalError(null);
                  }}
                  className="px-4 py-2 border border-[#E2E8F0] hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-500/50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Create Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#E2E8F0] overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between p-5 border-b border-[#E2E8F0]">
              <h3 className="font-bold text-[#0F172A] text-lg">Reset Password</h3>
              <button
                onClick={() => {
                  setResetStaff(null);
                  setResetModalError(null);
                  setResetSuccessMessage(null);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-[#64748B] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="p-5 space-y-4">
              <p className="text-sm text-[#334155]">
                Resetting password for <strong className="text-[#0F172A]">{resetStaff.full_name}</strong> ({resetStaff.email}).
              </p>

              {resetModalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-1.5 font-medium">
                  <AlertCircle className="h-4 w-4 mt-0.5 text-red-600 flex-shrink-0" />
                  <span>{resetModalError}</span>
                </div>
              )}

              {resetSuccessMessage && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700 font-medium">
                  {resetSuccessMessage}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">New Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Enter new secure password (min 8 chars)"
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  className="w-full h-11 px-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 focus:border-[#0D9488]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setResetStaff(null);
                    setResetModalError(null);
                    setResetSuccessMessage(null);
                  }}
                  className="px-4 py-2 border border-[#E2E8F0] hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResetting || !!resetSuccessMessage}
                  className="inline-flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-500/50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  {isResetting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
