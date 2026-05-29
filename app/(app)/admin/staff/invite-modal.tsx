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
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-sm font-bold tracking-wide transition-all shadow-[0_0_15px_rgba(139,92,246,0.2)] cursor-pointer"
      >
        <UserPlus className="h-4 w-4" />
        <span>Invite Staff</span>
      </button>

      {/* Modal Dialog Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          
          {/* Modal Card */}
          <div className="bg-[#070b12] rounded-2xl border border-[#151f33] shadow-2xl w-full max-w-md overflow-hidden relative animate-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-[#151f33]">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[rgba(139,92,246,0.08)] border border-[rgba(139,92,246,0.15)] flex items-center justify-center text-[#8b5cf6]">
                  <UserPlus className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-zinc-100 text-lg">Invite Staff Member</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-zinc-400 hover:text-zinc-200 p-1.5 rounded-lg hover:bg-[#121c30]/50 transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              
              {/* Error Message */}
              {error && (
                <div className="p-3 text-xs bg-red-950/20 border border-red-500/20 text-red-400 rounded-xl leading-relaxed font-semibold">
                  {error}
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="p-3 text-xs bg-violet-950/20 border border-violet-500/20 text-violet-400 rounded-xl font-semibold leading-relaxed">
                  Invitation sent successfully! An email has been sent.
                </div>
              )}

              {/* Email Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wide">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading || success}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#151f33] bg-[#0b1220] text-zinc-100 placeholder-zinc-500 text-sm focus:border-[#8b5cf6] focus:bg-[#070b12] focus:outline-none transition-all disabled:opacity-50"
                />
              </div>

              {/* Role Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wide">
                  Clinical Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  disabled={loading || success}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#151f33] bg-[#0b1220] text-zinc-100 text-sm focus:border-[#8b5cf6] focus:bg-[#070b12] focus:outline-none transition-all disabled:opacity-50 [&>option]:bg-[#070b12] [&>option]:text-zinc-100"
                >
                  <option value="receptionist">Receptionist (Admin & Files access)</option>
                  <option value="doctor">Doctor (Full clinical & Prescription access)</option>
                  <option value="admin">Admin (System control & Audit logs)</option>
                </select>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#151f33] mt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={loading || success}
                  className="px-4 py-2.5 rounded-xl border border-[#151f33] text-zinc-400 hover:bg-[#121c30]/50 text-sm font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || success}
                  className="px-5 py-2.5 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-sm font-bold tracking-wide transition-all shadow-[0_0_15px_rgba(139,92,246,0.2)] flex items-center gap-2 cursor-pointer disabled:opacity-50"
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
