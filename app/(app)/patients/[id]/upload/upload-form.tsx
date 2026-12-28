"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Upload, 
  FileText, 
  Image as ImageIcon,
  ShieldAlert, 
  Loader2, 
  CheckCircle,
  X,
  User,
  Info,
  AlertTriangle,
  FolderOpen
} from "lucide-react";
import { uploadPatientFile } from "@/lib/client-actions";
import { DbStaff } from "@/lib/auth";
import { toast } from "sonner";

interface PatientUploadFormProps {
  patient: any;
  staff: DbStaff;
  initialVisitId?: string;
}

export function PatientUploadForm({ patient, staff, initialVisitId }: PatientUploadFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 1. Initial State Definition
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<string>("");
  const [visitId, setVisitId] = useState<string>(initialVisitId || "");
  
  const [isDragActive, setIsDragActive] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  // 2. Drag & Drop events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    setErrorMessage(null);
    setLocalErrors({});

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setLocalErrors({});
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  // 3. Local Constraints Validation
  const validateAndSetFile = (selectedFile: File) => {
    const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
    const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    
    if (selectedFile.size > MAX_FILE_SIZE) {
      setErrorMessage("File exceeds the maximum size limit of 15MB");
      return;
    }

    if (!ALLOWED_MIME_TYPES.includes(selectedFile.type)) {
      setErrorMessage("Invalid file format. Only JPEG, PNG, WebP, and PDF files are accepted.");
      return;
    }

    setFile(selectedFile);
  };

  const handleRemoveFile = () => {
    setFile(null);
    setErrorMessage(null);
    setLocalErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // 4. Submit handler compiling FormData
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLocalErrors({});

    // Local validation checks
    const errors: Record<string, string> = {};
    if (!file) {
      errors.file = "Please select or drop a file to upload.";
    }
    if (!category) {
      errors.category = "Please select a valid report category.";
    }

    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      setErrorMessage("Please complete all required fields.");
      return;
    }

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append("file", file!);
      formData.append("category", category);
      if (visitId) {
        formData.append("visitId", visitId);
      }

      const result = await uploadPatientFile(patient.id, formData);
      if (result.success) {
        toast.success("Document uploaded successfully!");
        router.push(`/patients/${patient.id}`);
        router.refresh();
      } else {
        setErrorMessage(result.error ?? "Failed to save file.");
      }
    } catch (err: any) {
      setErrorMessage("An unexpected error occurred. Please try again or contact support.");
    } finally {
      setIsSaving(false);
    }
  };

  const hasAllergies = patient.allergies && patient.allergies.trim().length > 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      
      {/* Patient Demographic Card */}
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

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider font-mono">Registry ID:</span>
            <span className="font-mono text-xs font-bold text-[#0D9488] bg-teal-50 border border-teal-200/60 px-3 py-1 rounded-full">
              {patient.registration_no || "N/A"}
            </span>
          </div>
        </div>

        {/* Pulsing Allergies Alert */}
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

      {/* Upload Main grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Panel 1: Drag & Drop Zone */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-4">
          <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#0D9488]" />
            <span>Select File Document</span>
          </h3>

          <div className="space-y-4">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              className="hidden"
            />

            {!file ? (
              /* Drag Zone Box */
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-3.5 cursor-pointer transition-all duration-300 text-center select-none ${isDragActive ? "border-[#0D9488] bg-teal-50/50 scale-[0.99]" : "border-[#CBD5E1] hover:border-[#0D9488]/40 bg-slate-50/50"}`}
              >
                <div className="h-12 w-12 rounded-xl bg-white border border-[#CBD5E1] flex items-center justify-center text-[#94A3B8] group-hover:text-[#334155]">
                  <Upload className="h-6 w-6" />
                </div>
                
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#0F172A]">
                    Drag and drop file here, or <span className="text-[#0D9488] hover:underline">browse</span>
                  </p>
                  <p className="text-[10px] text-[#64748B] font-medium">
                    Supports PDF, JPEG, PNG, or WebP formats (Max 15MB)
                  </p>
                </div>
              </div>
            ) : (
              /* Selected File Details Preview Card */
              <div className="bg-slate-50 border border-[#E2E8F0] rounded-2xl p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 truncate">
                  <div className="h-11 w-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0D9488] flex-shrink-0">
                    {file.type === "application/pdf" ? (
                      <FileText className="h-6 w-6" />
                    ) : (
                      <ImageIcon className="h-6 w-6" />
                    )}
                  </div>
                  
                  <div className="truncate">
                    <p className="text-xs font-bold text-[#0F172A] truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-[10px] text-[#64748B] font-mono mt-0.5">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB · {file.type.split("/")[1]?.toUpperCase()}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className="text-zinc-500 hover:text-red-400 transition-colors p-1 cursor-pointer"
                  title="Remove File"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            
            {localErrors.file && (
              <p className="text-[11px] text-red-600 font-semibold">{localErrors.file}</p>
            )}
          </div>
        </div>

        {/* Panel 2: Category & Details */}
        <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-4">
          <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[#0D9488]" />
            <span>Tag Report Category</span>
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                Document Category <span className="text-red-500">*</span>
              </label>
              
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (localErrors.category) {
                    setLocalErrors(prev => {
                      const copy = { ...prev };
                      delete copy.category;
                      return copy;
                    });
                  }
                }}
                className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
              >
                <option value="" disabled className="text-[#94A3B8]">Select...</option>
                <option value="audiometry" className="text-[#334155]">Audiometry Chart / Report</option>
                <option value="scan" className="text-[#334155]">Nasal/Ear Endoscopy or CT scan</option>
                <option value="prescription" className="text-[#334155]">External Prescription Sheet</option>
                <option value="report" className="text-[#334155]">Lab Diagnostic / Pathology Report</option>
                <option value="other" className="text-[#334155]">Other Medical Documents</option>
              </select>
              
              {localErrors.category && (
                <p className="text-[11px] text-red-600 font-semibold mt-1">{localErrors.category}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
                Attach to Consultation (Optional)
              </label>
              
              <select
                value={visitId}
                onChange={(e) => setVisitId(e.target.value)}
                className="w-full bg-white border border-[#CBD5E1] focus:border-[#0D9488] text-[#334155] rounded-xl px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-[#0D9488]"
              >
                <option value="" className="text-[#334155]">Do not attach to a specific consultation</option>
                {patient.visits?.map((v: any) => {
                  const dateStr = new Date(v.visit_date).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                  });
                  const label = `Consultation on ${dateStr}${v.diagnosis ? ` (${v.diagnosis})` : v.chief_complaint ? ` (${v.chief_complaint})` : ""}`;
                  return (
                    <option key={v.id} value={v.id} className="text-[#334155]">
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="bg-slate-50 border border-[#E2E8F0] text-[#64748B] p-3.5 rounded-xl text-xs leading-relaxed flex items-start gap-2">
              <Info className="h-4 w-4 text-[#94A3B8] mt-0.5 flex-shrink-0" />
              <span>
                All uploaded documents are stored in private secure folders encrypted at rest. File preview urls are temporary and automatically expire after 15 minutes to guarantee clinical confidentiality under India DPDP Act guidelines.
              </span>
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
              <span>Uploading File & Saving Metadata...</span>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <CheckCircle className="h-4.5 w-4.5 text-white" />
              <span>Save & Upload Report</span>
            </div>
          )}
        </button>
      </div>

    </form>
  );
}
