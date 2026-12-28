"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { handleAvroKeyDown } from "@/lib/avro";
import { 
  User, 
  Activity, 
  ShieldAlert, 
  Loader2, 
  CheckCircle,
  Plus,
  Trash2,
  AlertTriangle,
  HeartPulse,
  Info,
  Calendar
} from "lucide-react";
import { updateVisit } from "@/lib/client-actions";
import { visitInsertSchema } from "@/lib/validators";
import { DbStaff } from "@/lib/auth";
import { toast } from "sonner";
import { ObservationImages, SavedImage, useObservationImages } from "../../observation-images";

interface MedicineItem {
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface EditVisitFormProps {
  patient: any;
  visit: any;
  staff: DbStaff;
}

export function EditVisitForm({ patient, visit, staff }: EditVisitFormProps) {
  const router = useRouter();
  
  // 1. Prepopulate State with existing visit data
  const [formData, setFormData] = useState({
    chiefComplaint: visit.chief_complaint || "",
    earFindings: visit.ear_findings || "",
    noseFindings: visit.nose_findings || "",
    throatFindings: visit.throat_findings || "",
    otherFindings: visit.other_findings || "",
    diagnosis: visit.diagnosis || "",
    procedureDone: visit.procedure_done || "",
    advice: visit.advice || "",
    followUpDate: visit.follow_up_date || "",
    prescriptionNotes: visit.prescriptions?.[0]?.notes || "",
  });

  const initialMedicines: MedicineItem[] = visit.prescriptions?.[0]?.prescription_items?.map((item: any) => ({
    drugName: item.drug_name || "",
    dosage: item.dosage || "",
    frequency: item.frequency || "",
    duration: item.duration || "",
    instructions: item.instructions || "",
  })) || [];

  const [medicines, setMedicines] = useState<MedicineItem[]>(initialMedicines);

  // Form states
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [bengaliEnabled, setBengaliEnabled] = useState(false);

  // Files arrive newest first; show images in the order they were pasted
  const savedImages: SavedImage[] = (patient.patient_files ?? [])
    .filter((file: any) => file.visit_id === visit.id && file.category === "observation")
    .map((file: any) => ({
      id: file.id,
      src: file.data_url ?? `/api/files/${file.id}`,
      canDelete: staff.role === "admin" || file.uploaded_by === staff.id,
    }))
    .reverse();
  const { saveImages, ...observationImages } = useObservationImages(patient.id, savedImages, isSaving);

  // Listen for Ctrl+M shortcut to toggle Bengali typing state
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "m" && e.ctrlKey) {
        e.preventDefault();
        setBengaliEnabled(prev => !prev);
        toast.info(`Bengali typing toggled ${!bengaliEnabled ? "ON" : "OFF"}`);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [bengaliEnabled]);

  // Field change helpers
  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  // Medicine list modification triggers
  const handleAddMedicine = () => {
    setMedicines(prev => [
      ...prev,
      { drugName: "", dosage: "", frequency: "", duration: "", instructions: "" }
    ]);
  };

  const handleRemoveMedicine = (index: number) => {
    setMedicines(prev => prev.filter((_, i) => i !== index));
    // Clear and reindex medicine validation errors after removal
    setErrors(prev => {
      const newErrors: Record<string, string> = {};
      for (const [key, value] of Object.entries(prev)) {
        const match = key.match(/^medicines\.(\d+)\.(.+)$/);
        if (match) {
          const errorIndex = parseInt(match[1], 10);
          if (errorIndex < index) {
            newErrors[key] = value;
          } else if (errorIndex > index) {
            newErrors[`medicines.${errorIndex - 1}.${match[2]}`] = value;
          }
        } else {
          newErrors[key] = value;
        }
      }
      return newErrors;
    });
  };

  const handleMedicineChange = (index: number, field: keyof MedicineItem, value: string) => {
    setMedicines(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });

    if (field === "drugName" && errors[`medicines.${index}.drugName`]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[`medicines.${index}.drugName`];
        return copy;
      });
    }
  };

  // 2. Submit Handler utilizing Server Action
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setErrors({});

    const payload = {
      ...formData,
      chiefComplaint: formData.chiefComplaint || null,
      earFindings: formData.earFindings || null,
      noseFindings: formData.noseFindings || null,
      throatFindings: formData.throatFindings || null,
      otherFindings: formData.otherFindings || null,
      diagnosis: formData.diagnosis || null,
      procedureDone: formData.procedureDone || null,
      advice: formData.advice || null,
      followUpDate: formData.followUpDate || null,
      prescriptionNotes: formData.prescriptionNotes || null,
      medicines: medicines.map(med => ({
        drugName: med.drugName,
        dosage: med.dosage || null,
        frequency: med.frequency || null,
        duration: med.duration || null,
        instructions: med.instructions || null
      }))
    };

    // Client-side schema verification via Zod
    const validated = visitInsertSchema.safeParse(payload);
    if (!validated.success) {
      const fieldErrors: Record<string, string> = {};
      validated.error.issues.forEach(issue => {
        const path = issue.path.join(".");
        fieldErrors[path] = issue.message;
      });
      setErrors(fieldErrors);
      setErrorMessage("Please correct the validation errors in the fields.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateVisit(visit.id, payload);
      if (result.success) {
        const imageError = await saveImages(visit.id);
        if (imageError) {
          setErrorMessage(`The visit was saved, but an image change was not: ${imageError} Press update to try again.`);
          return;
        }
        toast.success("Clinical visit updated successfully!");
        router.push(`/patients/${patient.id}`);
        router.refresh();
      } else {
        setErrorMessage(result.error ?? "Failed to update clinical encounter.");
      }
    } catch (err: any) {
      setErrorMessage("An unexpected error occurred. Please try again or contact support.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
      e.preventDefault();
    }
  };

  const hasAllergies = patient.allergies && patient.allergies.trim().length > 0;

  return (
    <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="space-y-6">
      
      {/* Patient Demographic Context Header */}
      <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(13,148,136,0.04),rgba(255,255,255,0))] pointer-events-none"></div>
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0D9488] flex-shrink-0">
              <User className="h-5.5 w-5.5" />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-[#0F172A]">{patient.full_name}</h4>
              <p className="text-xs text-[#64748B] mt-0.5">
                {patient.age_years !== null ? `${patient.age_years} Years` : "Age N/A"} · {patient.sex?.toUpperCase()}
                {patient.phone ? ` · ${patient.phone}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            {/* Bengali Typing Toggle */}
            <button
              type="button"
              onClick={() => setBengaliEnabled(!bengaliEnabled)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 ${
                bengaliEnabled 
                  ? "bg-[#F0FDFA] text-[#0D9488] border-[#0D9488] shadow-xs" 
                  : "bg-white text-[#64748B] border-[#CBD5E1] hover:border-[#64748B]"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${bengaliEnabled ? "bg-[#0D9488] animate-pulse" : "bg-zinc-300"}`}></span>
              <span>Bengali Typing {bengaliEnabled ? "ON" : "OFF"}</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono bg-slate-100 text-slate-500 rounded border border-slate-200/80 ml-1">
                Ctrl+M
              </kbd>
            </button>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider font-mono">Registry ID:</span>
              <span className="font-mono text-xs font-bold text-[#0D9488] bg-teal-50 border border-teal-200/60 px-3 py-1 rounded-full">
                {patient.registration_no || "N/A"}
              </span>
            </div>
          </div>
        </div>

        {/* Pulsing Critical Allergies Alert Banner */}
        {hasAllergies && (
          <div className="bg-[#FEF2F2] border border-[#FCA5A5]/40 text-[#B91C1C] p-4 rounded-xl text-xs font-bold flex items-center gap-3 mt-4 animate-pulse">
            <AlertTriangle className="h-5 w-5 text-[#DC2626] flex-shrink-0" />
            <div>
              <span className="text-[10px] uppercase font-mono text-[#B91C1C] block mb-0.5">CRITICAL CLINICAL ALERT - KNOWN ALLERGIES</span>
              <span className="text-[#991B1B] text-sm font-bold">{patient.allergies}</span>
            </div>
          </div>
        )}
      </div>

      {/* Universal error banner */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-xs font-bold flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-red-500 flex-shrink-0 animate-bounce" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Grid segments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        
        {/* LEFT COLUMN: Clinical Examination and Notes */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-5">
          <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0D9488]" />
            <span>Clinical Observations</span>
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                Chief Complaint
              </label>
              <textarea
                value={formData.chiefComplaint}
                onChange={(e) => handleChange("chiefComplaint", e.target.value)}
                onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                placeholder="Describe patient's presenting symptoms or reasons for visit..."
                rows={2}
                className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Ear Findings (Otoscopy)
                </label>
                <textarea
                  value={formData.earFindings}
                  onChange={(e) => handleChange("earFindings", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="Ear canal, tympanic membrane observations..."
                  rows={3}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Nose Findings (Rhinoscopy)
                </label>
                <textarea
                  value={formData.noseFindings}
                  onChange={(e) => handleChange("noseFindings", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="Nasal septum, turbinate mucosa observations..."
                  rows={3}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Throat Findings (Laryngoscopy)
                </label>
                <textarea
                  value={formData.throatFindings}
                  onChange={(e) => handleChange("throatFindings", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="Oral cavity, tonsil, posterior pharyngeal wall..."
                  rows={3}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Other / Neck Observations
                </label>
                <textarea
                  value={formData.otherFindings}
                  onChange={(e) => handleChange("otherFindings", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="Lymph nodes, general physical parameters..."
                  rows={3}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>
            </div>

            <ObservationImages {...observationImages} disabled={isSaving} />

            <div className="border-t border-[#E2E8F0] pt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Clinical Diagnosis
                </label>
                <input
                  type="text"
                  value={formData.diagnosis}
                  onChange={(e) => handleChange("diagnosis", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="e.g. Acute Otitis Media (AOM), DNS..."
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                    Procedure Done
                  </label>
                  <input
                    type="text"
                    value={formData.procedureDone}
                    onChange={(e) => handleChange("procedureDone", e.target.value)}
                    onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                    placeholder="e.g. Ear syringing, suction..."
                    className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                    Follow-Up Date
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Calendar className="h-4 w-4 text-[#94A3B8]" />
                    </div>
                    <input
                      type="date"
                      value={formData.followUpDate}
                      onChange={(e) => handleChange("followUpDate", e.target.value)}
                      className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] rounded-xl px-4 py-2.5 pl-10 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Special Advice / Instructions
                </label>
                <textarea
                  value={formData.advice}
                  onChange={(e) => handleChange("advice", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="Rest instructions, dietary guidance, precautions..."
                  rows={2}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Prescription medicines dynamic builder */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
            <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-[#0D9488]" />
              <span>Rx (Medication Prescriptions)</span>
            </h3>
            
            <button
              type="button"
              onClick={handleAddMedicine}
              className="flex items-center gap-1 bg-teal-50 border border-teal-100/80 hover:bg-teal-100 text-[#0D9488] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Drug</span>
            </button>
          </div>

          <div className="space-y-4">
            
            {/* Dynamic medicine rows list */}
            {medicines.length === 0 ? (
              <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#64748B] italic">
                No medications added yet. Click "Add Drug" to prescribe.
              </div>
            ) : (
              <div className="space-y-4">
                {medicines.map((med, index) => {
                  const hasDrugError = errors[`medicines.${index}.drugName`];

                  return (
                    <div 
                      key={index} 
                      className="bg-slate-50/50 border border-[#E2E8F0] rounded-xl p-4 space-y-3 relative group"
                    >
                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={() => handleRemoveMedicine(index)}
                        className="absolute top-3.5 right-3.5 text-zinc-500 hover:text-red-400 transition-colors p-1 cursor-pointer"
                        title="Delete Medicine"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                      <span className="text-[10px] font-bold text-[#0D9488] font-mono uppercase block">
                        Drug Row #{index + 1}
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 font-sans">
                            Drug Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={med.drugName}
                            onChange={(e) => handleMedicineChange(index, "drugName", e.target.value)}
                            onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                            placeholder="e.g. Paracetamol, Amoxicillin..."
                            className={`w-full bg-white border ${hasDrugError ? "border-red-300 focus:border-red-500" : "border-[#CBD5E1] focus:border-[#0D9488]"} text-[#334155] placeholder-[#94A3B8] rounded-lg px-3 py-1.5 text-xs outline-none transition-colors`}
                          />
                          {hasDrugError && (
                            <p className="text-[10px] text-red-400 font-semibold mt-1">{hasDrugError}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 font-sans">
                            Dosage
                          </label>
                          <input
                            type="text"
                            value={med.dosage}
                            onChange={(e) => handleMedicineChange(index, "dosage", e.target.value)}
                            onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                            placeholder="e.g. 500 mg, 5 ml..."
                            className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-lg px-3 py-1.5 text-xs outline-none transition-colors"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 font-sans">
                            Frequency
                          </label>
                          <input
                            type="text"
                            value={med.frequency}
                            onChange={(e) => handleMedicineChange(index, "frequency", e.target.value)}
                            onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                            placeholder="e.g. 1-0-1, Once daily..."
                            className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-lg px-3 py-1.5 text-xs outline-none transition-colors"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 font-sans">
                            Duration
                          </label>
                          <input
                            type="text"
                            value={med.duration}
                            onChange={(e) => handleMedicineChange(index, "duration", e.target.value)}
                            onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                            placeholder="e.g. 5 days, 2 weeks..."
                            className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-lg px-3 py-1.5 text-xs outline-none transition-colors"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-zinc-500 mb-1 font-sans">
                            Instructions
                          </label>
                          <input
                            type="text"
                            value={med.instructions}
                            onChange={(e) => handleMedicineChange(index, "instructions", e.target.value)}
                            onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                            placeholder="e.g. After food, chewable..."
                            className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-lg px-3 py-1.5 text-xs outline-none transition-colors"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-t border-[#E2E8F0] pt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                  Prescription Notes
                </label>
                <textarea
                  value={formData.prescriptionNotes}
                  onChange={(e) => handleChange("prescriptionNotes", e.target.value)}
                  onKeyDown={(e) => handleAvroKeyDown(e, bengaliEnabled)}
                  placeholder="General notes on prescriptions, pharmacy instructions, or follow-ups..."
                  rows={3}
                  className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] placeholder-[#94A3B8] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
                />
              </div>

              {/* Informative info banner for drug safety */}
              <div className="bg-slate-50 border border-[#E2E8F0] text-[#64748B] p-3.5 rounded-xl text-[11px] flex items-center gap-2">
                <Info className="h-4 w-4 text-[#94A3B8] flex-shrink-0" />
                <span>
                  Please double-check patient allergies before writing prescriptions. Added items will generate print-ready prescription logs automatically.
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Submission & Cancel triggers */}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <button
          type="button"
          onClick={() => router.push(`/patients/${patient.id}`)}
          className="w-full sm:w-auto bg-white hover:bg-slate-50 border border-[#CBD5E1] text-[#334155] py-3.5 px-8 rounded-xl font-bold text-sm tracking-wide transition-all duration-200 cursor-pointer text-center shadow-sm"
        >
          Cancel & Exit
        </button>
        
        <button
          type="submit"
          disabled={isSaving}
          className="flex-1 w-full bg-[#0D9488] enabled:hover:bg-[#0F766E] text-white py-3.5 px-6 rounded-xl font-bold text-sm tracking-wide shadow-sm disabled:opacity-50 disabled:cursor-not-allowed enabled:cursor-pointer transition-all duration-300 flex items-center justify-center gap-2"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Updating Clinical Visit & Prescription...</span>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <CheckCircle className="h-4.5 w-4.5 text-white" />
              <span>Update Clinical Visit</span>
            </div>
          )}
        </button>
      </div>

    </form>
  );
}
