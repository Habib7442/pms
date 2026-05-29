"use client";

import { useState } from "react";
import { inviteStaffUser } from "@/actions/admin";
import { UserPlus, X, Loader2 } from "lucide-react";

interface InviteModalProps {
  onSuccess?: () => void;
}

export function InviteModal({ onSuccess }: InviteModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "doctor" | "receptionist">("receptionist");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await inviteStaffUser(email, role);
      if (!res.success) {
        setError(res.error || "Failed to invite staff user.");
      } else {
        setSuccess(true);
        setEmail("");
        setRole("receptionist");
        if (onSuccess) onSuccess();
        // Close modal after a brief delay
        setTimeout(() => {
          setIsOpen(false);
          setSuccess(false);
        }, 1500);
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d766e] hover:bg-[#115e59] text-white text-sm font-bold tracking-wide transition-all shadow-[0_2px_4px_rgba(13,118,110,0.1)] cursor-pointer"
      >
        <UserPlus className="h-4 w-4" />
        <span>Invite Staff</span>
      </button>

      {/* Modal Dialog Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          
          {/* Modal Card */}
          <div className="bg-white rounded-2xl border border-[#e2e8f0] shadow-2xl w-full max-w-md overflow-hidden relative animate-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-[#e2e8f0]">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[rgba(13,118,110,0.06)] border border-[rgba(13,118,110,0.1)] flex items-center justify-center text-[#0d766e]">
                  <UserPlus className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-slate-800 text-lg">Invite Staff Member</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              
              {/* Error Message */}
              {error && (
                <div className="p-3 text-xs bg-red-50 border border-red-100 text-red-600 rounded-xl leading-relaxed">
                  {error}
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="p-3 text-xs bg-teal-50 border border-teal-100 text-[#0d766e] rounded-xl font-semibold leading-relaxed">
                  Invitation sent successfully! An email has been sent.
                </div>
              )}

              {/* Email Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading || success}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#e2e8f0] bg-slate-50 text-slate-800 placeholder-slate-400 text-sm focus:border-[#0d766e] focus:bg-white focus:outline-none transition-all disabled:opacity-50"
                />
              </div>

              {/* Role Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  Clinical Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  disabled={loading || success}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#e2e8f0] bg-slate-50 text-slate-800 text-sm focus:border-[#0d766e] focus:bg-white focus:outline-none transition-all disabled:opacity-50"
                >
                  <option value="receptionist">Receptionist (Admin & Files access)</option>
                  <option value="doctor">Doctor (Full clinical & Prescription access)</option>
                  <option value="admin">Admin (System control & Audit logs)</option>
                </select>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#e2e8f0] mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={loading || success}
                  className="px-4 py-2.5 rounded-xl border border-[#e2e8f0] text-slate-600 hover:bg-slate-50 text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || success}
                  className="px-5 py-2.5 rounded-xl bg-[#0d766e] hover:bg-[#115e59] text-white text-sm font-bold tracking-wide transition-all shadow-[0_2px_4px_rgba(13,118,110,0.1)] flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{loading ? "Sending..." : "Send Invitation"}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
