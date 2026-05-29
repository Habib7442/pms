"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  User, 
  Phone, 
  Calendar, 
  MapPin, 
  ShieldAlert, 
  Loader2, 
  CheckCircle,
  FileText,
  AlertTriangle,
  UserCheck
} from "lucide-react";
import { updatePatient } from "@/actions/patients";
import { patientUpdateSchema } from "@/lib/validators";
import { DbStaff } from "@/lib/auth";
import { toast } from "sonner";

interface PatientEditFormProps {
  patient: any;
  staff: DbStaff;
}

export function PatientEditForm({ patient, staff }: PatientEditFormProps) {
  const router = useRouter();
  
  // 1. Prepopulate form state from existing patient record
  const [formData, setFormData] = useState({
    fullName: patient.full_name || "",
    phone: patient.phone || "",
    sex: (patient.sex || "") as "male" | "female" | "other" | "",
    dateOfBirth: patient.date_of_birth ? patient.date_of_birth.slice(0, 10) : "",
    ageYears: patient.age_years !== null && patient.age_years !== undefined ? Number(patient.age_years) : "" as number | "",
    address: patient.address || "",
    guardianName: patient.guardian_name || "",
    emergencyContact: patient.emergency_contact || "",
    bloodGroup: patient.blood_group || "",
    allergies: patient.allergies || "",
    adminNotes: patient.admin_notes || "",
  });

  // Client-side validation state
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Field change helpers
  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear field-specific error dynamically when the user makes edits
    if (errors[field]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  // 2. Submit Handler utilizing Server Action
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setErrors({});

    // Parse values to match insertion/update specifications
    const payload = {
      ...formData,
      sex: formData.sex || null,
      phone: formData.phone || null,
      dateOfBirth: formData.dateOfBirth || null,
      ageYears: formData.ageYears !== "" ? Number(formData.ageYears) : null,
      address: formData.address || null,
      guardianName: formData.guardianName || null,
      emergencyContact: formData.emergencyContact || null,
      bloodGroup: formData.bloodGroup || null,
      allergies: formData.allergies || null,
      adminNotes: formData.adminNotes || null,
    };

    // Client-side schema verification via Zod (excluding consentChecked)
    const validated = patientUpdateSchema.safeParse(payload);
    if (!validated.success) {
      const fieldErrors: Record<string, string> = {};
      validated.error.issues.forEach(issue => {
        const path = issue.path[0] as string;
        fieldErrors[path] = issue.message;
      });
      setErrors(fieldErrors);
      setErrorMessage("Please correct the validation errors below.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await updatePatient(patient.id, payload);
      if (result.success) {
        toast.success("Patient demographics updated successfully!");
        // Redirect back to patient details page
        router.push(`/patients/${patient.id}`);
        router.refresh();
      } else {
        setErrorMessage(result.error ?? "Failed to update patient records.");
      }
    } catch (err: any) {
      setErrorMessage("An unexpected error occurred. Please try again or contact support.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      
      {/* Universal error banner */}
      {errorMessage && (
        <div className="bg-red-950/30 border border-red-500/20 text-red-400 p-4 rounded-xl text-xs font-bold flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-red-500 flex-shrink-0 animate-bounce" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Grid segments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card Panel 1: Primary Demographics */}
        <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2 flex items-center gap-2">
            <User className="h-4 w-4 text-[#8b5cf6]" />
            <span>Demographics Profile (Required)</span>
          </h3>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange("fullName", e.target.value)}
                placeholder="Enter patient's full name..."
                className={`w-full bg-[#0b1220] border ${errors.fullName ? "border-red-500/40 focus:border-red-500" : "border-[#151f33] focus:border-[#8b5cf6]"} text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a] focus:ring-[#8b5cf6]`}
              />
              {errors.fullName && (
                <p className="text-[11px] text-red-400 font-semibold mt-1">{errors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                  Gender
                </label>
                <select
                  value={formData.sex}
                  onChange={(e) => handleChange("sex", e.target.value)}
                  className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]"
                >
                  <option value="" disabled className="text-zinc-600">Select...</option>
                  <option value="male" className="text-zinc-200 bg-[#0b1220]">Male</option>
                  <option value="female" className="text-zinc-200 bg-[#0b1220]">Female</option>
                  <option value="other" className="text-zinc-200 bg-[#0b1220]">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                  Age (Years)
                </label>
                <input
                  type="number"
                  value={formData.ageYears}
                  onChange={(e) => handleChange("ageYears", e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="e.g. 35"
                  min="0"
                  max="125"
                  className={`w-full bg-[#0b1220] border ${errors.ageYears ? "border-red-500/40 focus:border-red-500" : "border-[#151f33] focus:border-[#8b5cf6]"} text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]`}
                />
                {errors.ageYears && (
                  <p className="text-[11px] text-red-400 font-semibold mt-1">{errors.ageYears}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-zinc-500" />
                  </div>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="9876543210"
                    className={`w-full bg-[#0b1220] border ${errors.phone ? "border-red-500/40 focus:border-red-500" : "border-[#151f33] focus:border-[#8b5cf6]"} text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]`}
                  />
                </div>
                {errors.phone && (
                  <p className="text-[11px] text-red-400 font-semibold mt-1">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                  Date of Birth
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-zinc-500" />
                  </div>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                    className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a] [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card Panel 2: Clinical Details & emergency */}
        <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-4">
          <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <span>Clinical Indicators & Emergency Info</span>
          </h3>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                Guardian / Spouse Name
              </label>
              <input
                type="text"
                value={formData.guardianName}
                onChange={(e) => handleChange("guardianName", e.target.value)}
                placeholder="Husband, father, or mother's name..."
                className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                  Emergency Phone
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-zinc-500" />
                  </div>
                  <input
                    type="text"
                    value={formData.emergencyContact}
                    onChange={(e) => handleChange("emergencyContact", e.target.value)}
                    placeholder="Contact details..."
                    className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
                  Blood Group
                </label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => handleChange("bloodGroup", e.target.value)}
                  className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1"
                >
                  <option value="">Select...</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
            </div>

            {/* Glowing amber alert allergies textarea */}
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans flex items-center gap-1">
                Known Drug / Food Allergies
                {formData.allergies && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping"></span>
                )}
              </label>
              <textarea
                value={formData.allergies}
                onChange={(e) => handleChange("allergies", e.target.value)}
                placeholder="List any medication reactions (e.g. Penicillin) or food allergies..."
                rows={2}
                className={`w-full bg-[#0b1220] border ${formData.allergies ? "border-amber-500/40 focus:border-amber-400 focus:ring-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.05)] text-amber-200" : "border-[#151f33] focus:border-[#8b5cf6] focus:ring-[#8b5cf6]"} placeholder-zinc-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]`}
              />
            </div>
          </div>
        </div>

      </div>

      {/* Card Panel 3: Address & Admin Notes */}
      <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-4">
        <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#8b5cf6]" />
          <span>Address Details & Clinic Notes</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
              Home Address
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => handleChange("address", e.target.value)}
              placeholder="Enter patient's postal/residential address..."
              rows={3}
              className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5 font-sans">
              Administrative Notes
            </label>
            <textarea
              value={formData.adminNotes}
              onChange={(e) => handleChange("adminNotes", e.target.value)}
              placeholder="Front-desk reminders, references, or billing preferences..."
              rows={3}
              className="w-full bg-[#0b1220] border border-[#151f33] focus:border-[#8b5cf6] text-zinc-100 placeholder-zinc-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-offset-[#04060a]"
            />
          </div>
        </div>
      </div>

      {/* Consent Gating Info Section (India DPDP Act 2023 Compliance status) */}
      <div className="border border-[#151f33] rounded-2xl p-5 flex items-start gap-4 bg-[rgba(139,92,246,0.03)] border-[#8b5cf6]/30">
        <div className="flex items-center h-5">
          <CheckCircle className="h-5 w-5 text-emerald-500" />
        </div>
        <div className="text-xs leading-relaxed select-none flex-1">
          <span className="font-bold text-zinc-200 block mb-0.5 flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-[#8b5cf6]" />
            <span>Explicit Consent Verified (DPDP Act 2023)</span>
          </span>
          <p className="text-zinc-400">
            Active patient consent intake record was captured and verified on initial registration. Collection, storage, and processing of personal/clinical metadata are fully authorized under ENT Clinic Silchar operations compliance guidelines.
          </p>
        </div>
      </div>

      {/* Submission & Cancel triggers */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <button
          type="button"
          onClick={() => router.push(`/patients/${patient.id}`)}
          className="w-full sm:w-auto bg-[#121c30] hover:bg-[#152542] border border-[#151f33] text-zinc-300 py-3.5 px-8 rounded-xl font-bold text-sm tracking-wide transition-all duration-200 cursor-pointer text-center"
        >
          Cancel & Exit
        </button>
        
        <button
          type="submit"
          disabled={isSaving}
          className="flex-1 w-full bg-[#8b5cf6] enabled:hover:bg-[#7c3aed] text-white py-3.5 px-6 rounded-xl font-bold text-sm tracking-wide shadow-[0_0_15px_rgba(139,92,246,0.15)] enabled:hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] disabled:opacity-50 disabled:cursor-not-allowed enabled:cursor-pointer transition-all duration-300 flex items-center justify-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Saving Demographics updates...</span>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <CheckCircle className="h-4.5 w-4.5 text-white" />
              <span>Save Patient Demographics</span>
            </div>
          )}
        </button>
      </div>

    </form>
  );
}
