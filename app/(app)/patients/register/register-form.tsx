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
import { registerPatient } from "@/lib/client-actions";
import { patientInsertSchema } from "@/lib/validators";
import { DbStaff } from "@/lib/auth";

interface PatientRegisterFormProps {
  staff: DbStaff;
}

export function PatientRegisterForm({ staff }: PatientRegisterFormProps) {
  const router = useRouter();
  
  // 1. Controlled form state management
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    sex: "" as "male" | "female" | "other" | "",
    dateOfBirth: "",
    ageYears: "" as number | "",
    address: "",
    guardianName: "",
    emergencyContact: "",
    bloodGroup: "",
    allergies: "",
    adminNotes: "",
    consentChecked: false,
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

    // Parse values to match insertion specifications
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

    // Client-side schema verification via Zod
    const validated = patientInsertSchema.safeParse(payload);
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
      const result = await registerPatient(payload);
      if (result.success && result.data) {
        // Dynamic revalidation and redirection to Fuzzy Search Hub
        router.push("/patients");
      } else {
        setErrorMessage(result.error ?? "Failed to save patient files.");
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
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-xs font-bold flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-red-500 flex-shrink-0 animate-bounce" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Grid segments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card Panel 1: Primary Demographics */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-4">
          <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
            <User className="h-4 w-4 text-[#0D9488]" />
            <span>Demographics Profile (Required)</span>
          </h3>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange("fullName", e.target.value)}
                placeholder="Enter patient's full name..."
                className={`w-full bg-white border ${errors.fullName ? "border-red-300 focus:border-red-500" : "border-[#CBD5E1] focus:border-[#0D9488]"} text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]`}
              />
              {errors.fullName && (
                <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Gender
                </label>
                <select
                  value={formData.sex}
                  onChange={(e) => handleChange("sex", e.target.value)}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                >
                  <option value="" disabled className="text-[#94A3B8]">Select...</option>
                  <option value="male" className="text-[#334155]">Male</option>
                  <option value="female" className="text-[#334155]">Female</option>
                  <option value="other" className="text-[#334155]">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Age (Years)
                </label>
                <input
                  type="number"
                  value={formData.ageYears}
                  onChange={(e) => handleChange("ageYears", e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="e.g. 35"
                  min="0"
                  max="125"
                  className={`w-full bg-white border ${errors.ageYears ? "border-red-300 focus:border-red-500" : "border-[#CBD5E1] focus:border-[#0D9488]"} text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]`}
                />
                {errors.ageYears && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.ageYears}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-[#94A3B8]" />
                  </div>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="9876543210"
                    className={`w-full bg-white border ${errors.phone ? "border-red-300 focus:border-red-500" : "border-[#CBD5E1] focus:border-[#0D9488]"} text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]`}
                  />
                </div>
                {errors.phone && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Date of Birth
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-[#94A3B8]" />
                  </div>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => handleChange("dateOfBirth", e.target.value)}
                    className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card Panel 2: Clinical Details & emergency */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-4">
          <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-500" />
            <span>Clinical Indicators & Emergency Info</span>
          </h3>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                Guardian / Spouse Name
              </label>
              <input
                type="text"
                value={formData.guardianName}
                onChange={(e) => handleChange("guardianName", e.target.value)}
                placeholder="Husband, father, or mother's name..."
                className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Emergency Phone
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-[#94A3B8]" />
                  </div>
                  <input
                    type="text"
                    value={formData.emergencyContact}
                    onChange={(e) => handleChange("emergencyContact", e.target.value)}
                    placeholder="Contact details..."
                    className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Blood Group
                </label>
                <select
                  value={formData.bloodGroup}
                  onChange={(e) => handleChange("bloodGroup", e.target.value)}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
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
              <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans flex items-center gap-1">
                Known Drug / Food Allergies
                {formData.allergies && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping"></span>
                )}
              </label>
              <textarea
                value={formData.allergies}
                onChange={(e) => handleChange("allergies", e.target.value)}
                placeholder="List any medication reactions (e.g. Penicillin) or food allergies..."
                rows={2}
                className={`w-full bg-white border ${formData.allergies ? "border-amber-300 focus:border-amber-500 focus:ring-amber-500 text-amber-900 bg-amber-50/20" : "border-[#CBD5E1] focus:border-[#0D9488] focus:ring-[#0D9488]"} placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1`}
              />
            </div>
          </div>
        </div>

      </div>

      {/* Card Panel 3: Address & Admin Notes */}
      <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-4">
        <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#0D9488]" />
          <span>Address Details & Clinic Notes</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
              Home Address
            </label>
            <textarea
              value={formData.address}
              onChange={(e) => handleChange("address", e.target.value)}
              placeholder="Enter patient's postal/residential address..."
              rows={3}
              className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
              Administrative Notes
            </label>
            <textarea
              value={formData.adminNotes}
              onChange={(e) => handleChange("adminNotes", e.target.value)}
              placeholder="Front-desk reminders, references, or billing preferences..."
              rows={3}
              className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
            />
          </div>
        </div>
      </div>

      {/* Consent Gating Section (India DPDP Act 2023 Compliance) */}
      <div className={`border rounded-2xl p-5 flex items-start gap-4 transition-all duration-300 ${formData.consentChecked ? "bg-teal-50/50 border-teal-200" : "bg-slate-50 border border-[#E2E8F0]"}`}>
        <div className="flex items-center h-5">
          <input
            id="consentChecked"
            type="checkbox"
            checked={formData.consentChecked}
            onChange={(e) => handleChange("consentChecked", e.target.checked)}
            className="h-4.5 w-4.5 rounded border-slate-300 bg-white text-[#0D9488] focus:ring-[#0D9488] cursor-pointer"
          />
        </div>
        <div className="text-xs leading-relaxed select-none cursor-pointer flex-1">
          <label htmlFor="consentChecked" className="font-bold text-slate-800 block mb-0.5 cursor-pointer flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-[#0D9488]" />
            <span>Explicit Consent Intakes (DPDP Act 2023)</span>
          </label>
          <p className="text-[#64748B]">
            By checking this box, I verify that the patient (or their legal guardian) has provided explicit, voluntary, and unambiguous consent to collect, store, and process their personal and clinical metadata for diagnostic, healthcare, and treatment operations at ENT Clinic Silchar.
          </p>
          {errors.consentChecked && (
            <p className="text-[11px] text-red-600 font-semibold mt-1">{errors.consentChecked}</p>
          )}
        </div>
      </div>

      {/* Submission trigger */}
      <button
        type="submit"
        disabled={isSaving || !formData.consentChecked}
        className="w-full bg-[#0D9488] enabled:hover:bg-[#0F766E] text-white py-3.5 px-6 rounded-xl font-bold text-sm tracking-wide shadow-sm disabled:opacity-50 disabled:cursor-not-allowed enabled:cursor-pointer transition-all duration-300 flex items-center justify-center gap-2"
      >
        {isSaving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-white" />
            <span>Acquiring Sequential Registry ID & Saving...</span>
          </>
        ) : (
          <div className="flex items-center gap-1.5">
            <CheckCircle className="h-4.5 w-4.5 text-white" />
            <span>Save Demographics & Initialize Clinic File</span>
          </div>
        )}
      </button>

    </form>
  );
}
