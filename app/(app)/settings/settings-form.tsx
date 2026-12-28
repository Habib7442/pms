"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  User, 
  Mail, 
  ShieldCheck, 
  Key, 
  Calendar,
  Loader2, 
  CheckCircle,
  AlertTriangle,
  Info,
  UserCheck
} from "lucide-react";
import { updateStaffProfile } from "@/lib/client-actions";
import { DbStaff } from "@/lib/auth";
import { toast } from "sonner";

interface SettingsFormProps {
  staff: DbStaff;
}

export function SettingsForm({ staff }: SettingsFormProps) {
  const router = useRouter();

  // 1. Initial State Definition
  const [fullName, setFullName] = useState(staff.full_name);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);

  // 2. Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setErrorField(null);

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setErrorField("fullName");
      setErrorMessage("Profile name must be at least 2 characters long.");
      return;
    }

    if (trimmedName.length > 100) {
      setErrorField("fullName");
      setErrorMessage("Profile name cannot exceed 100 characters.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateStaffProfile(trimmedName);
      if (result.success) {
        toast.success("Profile updated successfully!");
        router.refresh();
      } else {
        setErrorMessage(result.error ?? "Failed to update profile.");
      }
    } catch (err: any) {
      setErrorMessage("An unexpected error occurred. Please try again or contact support.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setFullName(staff.full_name);
    setErrorMessage(null);
    setErrorField(null);
  };

  const isNameChanged = fullName.trim() !== staff.full_name;

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: Read-Only Clinic Credentials Card */}
      <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(139,92,246,0.04),rgba(255,255,255,0))] pointer-events-none"></div>
        
        <div className="relative space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2.5 flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-[#8b5cf6]" />
            <span>Clinic Credentials & Metadata</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Account Email */}
            <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5 flex items-start gap-3">
              <Mail className="h-5 w-5 text-zinc-500 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Registered Email</span>
                <span className="font-semibold text-zinc-200 text-xs sm:text-sm">{staff.email || "No email linked"}</span>
              </div>
            </div>

            {/* Account Role */}
            <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5 flex items-start gap-3">
              <UserCheck className="h-5 w-5 text-zinc-500 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Assigned Clinic Role</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zinc-200 text-xs sm:text-sm capitalize">{staff.role}</span>
                  <span className="text-[9px] font-bold text-violet-400 bg-violet-950/30 border border-violet-500/20 px-2 py-0.5 rounded-full font-mono uppercase">
                    SYSTEM SECURE
                  </span>
                </div>
              </div>
            </div>

            {/* Internal Staff ID */}
            <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5 flex items-start gap-3">
              <Key className="h-5 w-5 text-zinc-500 mt-0.5 flex-shrink-0" />
              <div className="space-y-1 overflow-hidden">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Internal Registry ID</span>
                <span className="font-mono text-xs text-violet-400 block truncate" title={staff.id}>
                  {staff.id}
                </span>
              </div>
            </div>

            {/* Account Joined On */}
            <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5 flex items-start gap-3">
              <Calendar className="h-5 w-5 text-zinc-500 mt-0.5 flex-shrink-0" />
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Member Since</span>
                <span className="font-semibold text-zinc-200 text-xs sm:text-sm">
                  {new Date(staff.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                  })}
                </span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* SECTION 2: Profile Update Form */}
      <form onSubmit={handleSubmit} className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-6">
        
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2.5 flex items-center gap-2">
          <User className="h-4.5 w-4.5 text-[#8b5cf6]" />
          <span>Edit Profile Details</span>
        </h3>

        {/* Universal error banner */}
        {errorMessage && (
          <div className="bg-red-950/30 border border-red-500/20 text-red-400 p-4 rounded-xl text-xs font-bold flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-2 font-sans">
              Display Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your profile display name..."
              className={`w-full bg-[#0b1220] border ${errorField === "fullName" ? "border-red-500/40 focus:border-red-500" : "border-[#151f33] focus:border-[#8b5cf6]"} text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-3 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]`}
            />
            <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
              This name will be stamped on prescriptions, file uploads, patient registrations, and all immutable clinical auditing logs.
            </p>
          </div>

          {/* Legal and Security Auditing Notice */}
          <div className="bg-[#121c30]/20 border border-[#151f33] text-zinc-400 p-4 rounded-xl text-xs leading-relaxed flex items-start gap-3">
            <Info className="h-5 w-5 text-zinc-500 flex-shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono block mb-1">
                DPDP Act 2023 security logging notice
              </span>
              <span>
                Under standard clinic compliance mandates and the Digital Personal Data Protection Act, modifying your staff account name triggers an automated log audit record (<code className="text-violet-400 bg-violet-950/20 px-1.5 py-0.5 rounded font-mono">staff.profile_update</code>). This security entry stores both your old name, new name, and clerk metadata in the clinic's permanent database history.
              </span>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-[#151f33]/60">
          <button
            type="button"
            onClick={handleReset}
            disabled={!isNameChanged || isSaving}
            className="w-full sm:w-auto bg-[#121c30] hover:bg-[#152542] border border-[#151f33] disabled:opacity-50 disabled:hover:bg-[#121c30] text-zinc-300 py-2.5 px-6 rounded-xl font-bold text-xs tracking-wide transition-all duration-200 cursor-pointer disabled:cursor-not-allowed text-center"
          >
            Reset Form
          </button>
          
          <button
            type="submit"
            disabled={!isNameChanged || isSaving}
            className="w-full sm:w-auto bg-[#8b5cf6] enabled:hover:bg-[#7c3aed] text-white py-2.5 px-6 rounded-xl font-bold text-xs tracking-wide shadow-[0_0_15px_rgba(139,92,246,0.15)] enabled:hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] disabled:opacity-50 disabled:cursor-not-allowed enabled:cursor-pointer transition-all duration-300 flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                <span>Updating Profile...</span>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5 text-white" />
                <span>Save Profile Changes</span>
              </div>
            )}
          </button>
        </div>

      </form>
      
    </div>
  );
}
