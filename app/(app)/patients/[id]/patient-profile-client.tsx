"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  AlertTriangle, 
  FileText, 
  ChevronRight, 
  Lock, 
  Printer, 
  FolderOpen,
  ArrowLeft,
  Activity,
  Download,
  Info,
  Clock,
  Loader2,
  Edit,
  Trash2,
  Upload
} from "lucide-react";
import { getPatientFileUrl, deletePatientFile, deleteVisit } from "@/lib/client-actions";
import { DbStaff } from "@/lib/auth";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface PatientProfileClientProps {
  patient: any;
  staff: DbStaff;
}

export function PatientProfileClient({ patient, staff }: PatientProfileClientProps) {
  const [printingVisit, setPrintingVisit] = useState<any>(null);
  const [resolvingFileId, setResolvingFileId] = useState<string | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [deletingVisitId, setDeletingVisitId] = useState<string | null>(null);
  const router = useRouter();

  const handleDeleteFile = async (fileId: string) => {
    setDeletingFileId(fileId);
    try {
      const res = await deletePatientFile(fileId);
      if (res.success) {
        toast.success("File deleted permanently.");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to delete file.");
      }
    } catch (e: any) {
      toast.error("Error deleting file: " + e.message);
    } finally {
      setDeletingFileId(null);
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    setDeletingVisitId(visitId);
    try {
      const res = await deleteVisit(visitId);
      if (res.success) {
        toast.success("Consultation deleted permanently.");
        router.refresh();
      } else {
        toast.error(res.error ?? "Failed to delete consultation.");
      }
    } catch (e: any) {
      toast.error("Error deleting consultation: " + e.message);
    } finally {
      setDeletingVisitId(null);
    }
  };

  // 1. Enforce secure signed url previews for storage downloads
  const handleDownloadFile = async (file: any) => {
    setResolvingFileId(file.id);
    try {
      const res = await getPatientFileUrl(file.storage_path);
      if (res.success && res.url) {
        window.open(res.url, "_blank");
      } else {
        toast.error(res.error ?? "Failed to retrieve signed URL.");
      }
    } catch (e: any) {
      toast.error("Error resolving private files: " + e.message);
    } finally {
      setResolvingFileId(null);
    }
  };

  // 2. Prescription physical printing handler
  const handlePrint = (visit: any) => {
    setPrintingVisit(visit);
    // Let the print sheet render, then wait for its images so they are not missing on paper
    setTimeout(async () => {
      const images = Array.from(document.querySelectorAll<HTMLImageElement>(".print-sheet img"));
      const loaded = Promise.all(images.map((img) => img.decode().then(() => true, () => false)));
      const timeout = new Promise<boolean[]>((resolve) => setTimeout(() => resolve([false]), 10000));
      const results = await Promise.race([loaded, timeout]);
      if (results.includes(false)) {
        toast.error("Some images could not be loaded, so nothing was printed. Please try again.");
        return;
      }
      window.print();
    }, 150);
  };

  // Files arrive newest first; print images in the order they were pasted
  const printingImages = printingVisit
    ? (patient.patient_files ?? [])
        .filter((f: any) => f.visit_id === printingVisit.id && f.category === "observation")
        .reverse()
    : [];

  const hasAllergies = patient.allergies && patient.allergies.trim().length > 0;

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: Top Demographic Cards */}
      <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 relative overflow-hidden">
        
        {/* Subtle grid accent background */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(13,148,136,0.04),rgba(255,255,255,0))] pointer-events-none"></div>

        <div className="relative space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0D9488] flex-shrink-0">
                <User className="h-5.5 w-5.5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[#0F172A] font-sans tracking-tight">
                  {patient.full_name}
                </h1>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Created by {patient.creator?.full_name || "Receptionist"} on {new Date(patient.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
            </div>

            {/* Registration ID Monospace & Edit details trigger */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#64748B] font-bold uppercase tracking-wider font-mono">Registry ID:</span>
                <span className="font-mono text-xs font-bold text-[#0D9488] bg-teal-50 border border-teal-200/60 px-3 py-1 rounded-full">
                  {patient.registration_no || "N/A"}
                </span>
              </div>
              
              <Link
                href={`/patients/${patient.id}/edit`}
                className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] hover:border-[#0D9488]/40 hover:text-[#0D9488] text-[#334155] px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
              >
                <Edit className="h-3 w-3 text-[#0D9488]" />
                <span>Edit Details</span>
              </Link>
            </div>
          </div>

          {/* Demographic grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm text-[#334155]">
            <div className="space-y-1 bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest font-mono block">Age / Sex</span>
              <span className="font-semibold text-[#0F172A]">
                {patient.age_years !== null ? `${patient.age_years} Years` : "Age N/A"} 
                {patient.sex ? ` · ${patient.sex.toUpperCase()}` : ""}
              </span>
            </div>
            
            <div className="space-y-1 bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest font-mono block">Phone Number</span>
              <span className="font-semibold text-[#0F172A]">{patient.phone || "No phone logged"}</span>
            </div>

            <div className="space-y-1 bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest font-mono block">Guardian / Spouse</span>
              <span className="font-semibold text-[#0F172A] truncate block" title={patient.guardian_name || undefined}>
                {patient.guardian_name || "No guardian listed"}
              </span>
            </div>

            <div className="space-y-1 bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest font-mono block">Blood Group</span>
              <span className={`font-semibold ${patient.blood_group ? "text-[#0D9488] font-bold" : "text-[#64748B]"}`}>
                {patient.blood_group || "Unknown"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#334155]">
            <div className="space-y-1 bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest font-mono block">Residential Address</span>
              <span className="font-semibold text-[#0F172A] leading-relaxed block" title={patient.address || undefined}>
                {patient.address || "No address details listed."}
              </span>
            </div>

            <div className="space-y-1 bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest font-mono block">Emergency Contact</span>
              <span className="font-semibold text-[#0F172A] leading-relaxed block">
                {patient.emergency_contact || "No emergency details listed."}
              </span>
            </div>
          </div>

          {/* Known Allergies Warning indicator (prominent red banner) */}
          {hasAllergies ? (
            <div className="bg-[#FEF2F2] border border-[#FCA5A5]/40 text-[#B91C1C] p-4 rounded-xl text-xs font-bold flex items-center gap-3 animate-pulse">
              <AlertTriangle className="h-5 w-5 text-[#DC2626] flex-shrink-0" />
              <div>
                <span className="text-[10px] uppercase font-mono text-[#B91C1C] block mb-0.5">CRITICAL CLINICAL ALERT - KNOWN ALLERGIES</span>
                <span className="text-[#991B1B] text-sm font-bold">{patient.allergies}</span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-[#E2E8F0] text-[#64748B] p-3 rounded-xl text-xs flex items-center gap-2">
              <Info className="h-4 w-4 text-[#94A3B8]" />
              <span>No drug/food allergies logged. Always verify patient history before prescribing.</span>
            </div>
          )}

          {/* Admin Notes */}
          {patient.admin_notes && (
            <div className="bg-slate-50/50 border border-[#E2E8F0] p-4 rounded-xl text-xs leading-relaxed text-[#64748B]">
              <strong className="text-[#334155] block mb-1">Administrative Notes:</strong>
              {patient.admin_notes}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Dynamic Timeline & Files Stack */}
      <div className="space-y-10">
        
        {/* LEFT COLUMN: Clinical Timeline Timeline (Full width) */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h2 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-[#0D9488]" />
              <span>Clinical Encounter timeline</span>
            </h2>
            
            {staff.role !== "receptionist" && (
              <Link
                href={`/patients/${patient.id}/visit/new`}
                className="flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm"
              >
                <span>Record New Visit</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          {/* Visual Gating for Receptionist */}
          {staff.role === "receptionist" ? (
            <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-5 my-4">
              <div className="flex items-center justify-center h-14 w-14 rounded-full bg-teal-50 border border-teal-100 text-[#0D9488]">
                <Lock className="h-7 w-7 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h4 className="font-extrabold text-[#0F172A] text-base">Clinical Records Vault Gated</h4>
                <p className="text-[#64748B] text-xs max-w-sm mx-auto leading-relaxed">
                  Under standard clinic authorization rules and the Digital Personal Data Protection Act, detailed Ear, Nose, Throat diagnostic reports and active prescriptions are restricted to clinical practitioners (Doctors & Admins).
                </p>
              </div>
              <div className="text-[10px] text-[#64748B] font-mono bg-slate-100 px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                ROLE SECURE: RECEPTIONIST
              </div>
            </div>
          ) : patient.visits && patient.visits.length === 0 ? (
            /* Empty encounters state */
            <div className="bg-white border border-[#E2E8F0] shadow-sm p-12 text-center rounded-2xl flex flex-col items-center justify-center space-y-4">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-slate-50 border border-[#E2E8F0] text-[#94A3B8]">
                <Clock className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-[#334155] text-sm">No encounters recorded</h4>
                <p className="text-[#64748B] text-xs max-w-xs mx-auto">
                  Click the button above to record the initial Ear, Nose, and Throat physical examination for this patient.
                </p>
              </div>
            </div>
          ) : (
            /* Render full chronological visit list */
            <div className="space-y-6 relative pl-6 before:absolute before:inset-y-2 before:left-[11px] before:w-0.5 before:bg-[#E2E8F0]">
              
              {patient.visits.map((visit: any, index: number) => {
                return (
                  <div key={visit.id} className="relative group">
                    
                    {/* Bullet marker */}
                    <div className="absolute -left-[20px] top-1.5 h-3 w-3 rounded-full bg-white border-2 border-[#0D9488] z-10 group-hover:scale-110 transition-transform"></div>

                    <VisitCard 
                      visit={visit} 
                      patientId={patient.id}
                      staff={staff} 
                      onPrint={handlePrint} 
                      isFirst={index === 0} 
                      onDelete={handleDeleteVisit}
                      isDeleting={deletingVisitId === visit.id}
                      attachedFiles={patient.patient_files?.filter((f: any) => f.visit_id === visit.id) || []}
                      onDownloadFile={handleDownloadFile}
                      resolvingFileId={resolvingFileId}
                    />
                  </div>
                );
              })}

            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Patient Files Widget (Full width) */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h2 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono flex items-center gap-2">
              <FolderOpen className="h-4.5 w-4.5 text-[#0D9488]" />
              <span>Reports & Files ({patient.patient_files?.length || 0})</span>
            </h2>
            
            <Link
              href={`/patients/${patient.id}/upload`}
              className="flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm"
            >
              <span>Upload Report</span>
              <Download className="h-3.5 w-3.5 text-white rotate-180" />
            </Link>
          </div>

          <div>
            {patient.patient_files && patient.patient_files.length === 0 ? (
              /* Empty files state - styled exactly like empty encounters state */
              <div className="bg-white border border-[#E2E8F0] shadow-sm p-12 text-center rounded-2xl flex flex-col items-center justify-center space-y-4">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-slate-50 border border-[#E2E8F0] text-[#94A3B8]">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-[#334155] text-sm">No files uploaded</h4>
                  <p className="text-[#64748B] text-xs max-w-xs mx-auto">
                    Click the button above to upload diagnostic scans, audiograms, or private medical reports.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {patient.patient_files.map((file: any) => {
                  const isResolving = resolvingFileId === file.id;

                  return (
                    <div 
                      key={file.id} 
                      className="bg-white border border-[#E2E8F0] shadow-sm rounded-xl p-4 space-y-3 hover:border-[#0D9488]/30 transition-all duration-200"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-start gap-2.5 truncate">
                          <FileText className="h-4.5 w-4.5 text-[#0D9488] mt-0.5 flex-shrink-0" />
                          <div className="truncate">
                            <h4 className="text-xs font-bold text-[#0F172A] truncate" title={file.file_name}>
                              {file.file_name}
                            </h4>
                            <span className="text-[10px] text-[#64748B] font-mono block mt-0.5">
                              {file.file_size ? `${(file.file_size / 1024).toFixed(1)} KB` : "Size N/A"}
                            </span>
                          </div>
                        </div>

                        {/* Category tag */}
                        <span className="text-[9px] font-bold text-[#0D9488] bg-teal-50 border border-teal-200/50 px-2 py-0.5 rounded-md font-mono uppercase flex-shrink-0">
                          {file.category}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-[#E2E8F0]/80 text-[10px] text-[#64748B]">
                        <span>By {file.uploader?.full_name || "Staff"}</span>
                        
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleDownloadFile(file)}
                            disabled={isResolving || deletingFileId === file.id}
                            className="flex items-center gap-1 text-[#0D9488] hover:text-[#0F766E] font-bold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isResolving ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            <span>{isResolving ? "Resolving..." : "Preview"}</span>
                          </button>

                          {/* Delete file action */}
                          {(staff.role === "admin" || file.uploaded_by === staff.id) && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <button
                                  disabled={isResolving || deletingFileId === file.id}
                                  className="flex items-center gap-1 text-[#64748B] hover:text-red-500 font-bold transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  {deletingFileId === file.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin text-red-500" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                  )}
                                  <span>Delete</span>
                                </button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-white border border-[#E2E8F0] text-slate-800 rounded-2xl p-6 max-w-sm shadow-lg">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-slate-800 font-sans font-bold text-base flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5 text-red-500" />
                                    Delete Document Permanently?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription className="text-[#64748B] text-xs leading-relaxed mt-2">
                                    Are you sure you want to delete <span className="font-semibold text-slate-900">"{file.file_name}"</span>? This will permanently remove the file from storage and delete all clinical records associated with it. This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="mt-4 gap-2">
                                  <AlertDialogCancel className="bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50 rounded-xl px-4 py-2 text-xs">
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteFile(file.id)}
                                    className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-xs font-bold border-0 animate-none"
                                  >
                                    Confirm Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Hidden print template (visible ONLY in browser print viewport context) */}
      {printingVisit && (
        <div className="hidden print:block print-sheet text-black font-sans bg-white">
          
          <div>
            {/* Clinic Letterhead Header Layout */}
            <div className="flex justify-between items-start border-b border-black pb-3 mb-4 text-black">
              {/* Left Side: Logo and Doctor Info */}
              <div className="flex items-center gap-4">
                <img 
                  src="/header_logo.png" 
                  alt="THE ENT CLINIC - Dr. Abhishek Ray" 
                  className="h-16 w-auto object-contain"
                />
                <div className="flex flex-col">
                  <h1 className="text-lg font-extrabold text-[#1A365D] leading-none">
                    Dr. Abhishek Ray <span className="text-xs font-semibold text-black">(MS)</span>
                  </h1>
                  <p className="text-[10px] font-bold text-black uppercase tracking-wide mt-1.5 leading-tight">
                    ENT (Ear Nose Throat) Consultant
                  </p>
                  <p className="text-[10px] font-bold text-black uppercase tracking-wide leading-tight mt-0.5">
                    Head & Neck Surgeon
                  </p>
                </div>
              </div>

              {/* Right Side: Clinic Info */}
              <div className="text-right flex flex-col items-end">
                <h2 className="text-base font-extrabold text-[#991B1B] leading-none mb-1.5">
                  The ENT Clinic
                </h2>
                <p className="text-[9px] font-semibold text-gray-700 leading-tight">
                  Lochan Bairagi Road, Bilpar, Silchar-788001
                </p>
                <p className="text-[9px] font-semibold text-gray-700 leading-tight mt-0.5">
                  Mob: +91 94350 70156
                </p>
              </div>
            </div>

            {/* Patient Metadata Details (Dotted lines matching physical pad) */}
            <div className="flex justify-between items-center text-xs font-semibold text-black mb-6 gap-4 py-2 border-b border-black border-t">
              <div className="flex-1 flex items-baseline">
                <span className="flex-shrink-0">Name:</span>
                <span className="flex-grow border-b border-dotted border-black px-2 ml-1 text-xs font-bold font-sans">
                  {patient.full_name}
                </span>
              </div>
              <div className="w-24 flex items-baseline">
                <span className="flex-shrink-0">Age:</span>
                <span className="flex-grow border-b border-dotted border-black px-2 ml-1 text-center text-xs font-bold">
                  {patient.age_years !== null ? `${patient.age_years} Y` : "N/A"}
                </span>
              </div>
              <div className="w-28 flex items-baseline">
                <span className="flex-shrink-0">Sex:</span>
                <span className="flex-grow border-b border-dotted border-black px-2 ml-1 text-center text-xs font-bold">
                  {patient.sex?.toUpperCase() || "N/A"}
                </span>
              </div>
              <div className="w-44 flex items-baseline">
                <span className="flex-shrink-0">Date:</span>
                <span className="flex-grow border-b border-dotted border-black px-2 ml-1 text-center text-xs font-bold">
                  {new Date(printingVisit.visit_date).toLocaleDateString("en-IN", { 
                    day: "numeric", 
                    month: "short", 
                    year: "numeric" 
                  })}
                </span>
              </div>
            </div>

            {/* Pulsing Critical Allergies Alert Banner (if present) */}
            {hasAllergies && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-lg text-[10px] font-bold flex items-center gap-2 mb-4 uppercase">
                ⚠️ WARNING - KNOWN ALLERGIES / অ্যালার্জি সতর্কতা: {patient.allergies}
              </div>
            )}

            {/* 3-Column Layout: Left column for Observations, Right columns for Prescriptions */}
            <div className="grid grid-cols-3 gap-6 items-start">
              
              {/* Left Column (1/3 width): Clinical Observations & Findings */}
              <div className="col-span-1 space-y-4 pr-4 border-r border-gray-200 min-h-[300px]">
                {printingVisit.chief_complaint && (
                  <div>
                    <h4 className="text-[10px] font-bold text-black border-b border-black pb-0.5 mb-1.5 inline-block uppercase tracking-wider">
                      Chief Clinical Complaints
                    </h4>
                    <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                      {printingVisit.chief_complaint}
                    </p>
                  </div>
                )}

                {/* Ear, Nose, Throat, and Other findings */}
                {(printingVisit.ear_findings || printingVisit.nose_findings || printingVisit.throat_findings || printingVisit.other_findings) && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-[10px] font-bold text-black border-b border-black pb-0.5 mb-1.5 inline-block uppercase tracking-wider">
                      Findings
                    </h4>
                    
                    {printingVisit.ear_findings && (
                      <div className="text-xs">
                        <strong className="text-[9px] text-gray-500 block">Ear (Otoscopy):</strong>
                        <p className="text-gray-800 whitespace-pre-line leading-relaxed">{printingVisit.ear_findings}</p>
                      </div>
                    )}
                    {printingVisit.nose_findings && (
                      <div className="text-xs">
                        <strong className="text-[9px] text-gray-500 block">Nose (Rhinoscopy):</strong>
                        <p className="text-gray-800 whitespace-pre-line leading-relaxed">{printingVisit.nose_findings}</p>
                      </div>
                    )}
                    {printingVisit.throat_findings && (
                      <div className="text-xs">
                        <strong className="text-[9px] text-gray-500 block">Throat (Laryngoscopy):</strong>
                        <p className="text-gray-800 whitespace-pre-line leading-relaxed">{printingVisit.throat_findings}</p>
                      </div>
                    )}
                    {printingVisit.other_findings && (
                      <div className="text-xs">
                        <strong className="text-[9px] text-gray-500 block">Other:</strong>
                        <p className="text-gray-800 whitespace-pre-line leading-relaxed">{printingVisit.other_findings}</p>
                      </div>
                    )}
                  </div>
                )}

                {printingImages.length > 0 && (
                  <div className={`grid gap-2 pt-2 ${printingImages.length > 2 ? "grid-cols-2" : "grid-cols-1"}`}>
                    {printingImages.map((image: any, index: number) => (
                      <img
                        key={image.id}
                        src={image.data_url ?? `/api/files/${image.id}`}
                        alt={`Observation image ${index + 1}`}
                        className="w-full max-h-[40mm] object-contain"
                      />
                    ))}
                  </div>
                )}

                {printingVisit.diagnosis && (
                  <div className="pt-2">
                    <h4 className="text-[10px] font-bold text-black border-b border-black pb-0.5 mb-1.5 inline-block uppercase tracking-wider">
                      Diagnosis
                    </h4>
                    <p className="text-xs text-gray-800 font-bold leading-relaxed">
                      {printingVisit.diagnosis}
                    </p>
                  </div>
                )}

                {printingVisit.procedure_done && (
                  <div className="pt-2">
                    <h4 className="text-[10px] font-bold text-black border-b border-black pb-0.5 mb-1.5 inline-block uppercase tracking-wider">
                      Procedure Done
                    </h4>
                    <p className="text-xs text-gray-800 leading-relaxed font-semibold">
                      {printingVisit.procedure_done}
                    </p>
                  </div>
                )}

                {printingVisit.advice && (
                  <div className="pt-2">
                    <h4 className="text-[10px] font-bold text-black border-b border-black pb-0.5 mb-1.5 inline-block uppercase tracking-wider">
                      Advice
                    </h4>
                    <p className="text-xs text-gray-700 whitespace-pre-line leading-relaxed">
                      {printingVisit.advice}
                    </p>
                  </div>
                )}

                {printingVisit.follow_up_date && (
                  <div className="pt-2">
                    <h4 className="text-[10px] font-bold text-black border-b border-black pb-0.5 mb-1.5 inline-block uppercase tracking-wider">
                      Follow-up
                    </h4>
                    <p className="text-xs text-[#0D9488] font-bold">
                      {new Date(printingVisit.follow_up_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column (2/3 width): Prescribed Medications / Treatment */}
              <div className="col-span-2 space-y-4 pl-2">
                <div>
                  <h3 className="text-xs font-bold border-b border-black pb-1 mb-3 uppercase tracking-wider flex items-center justify-between">
                    <span>Treatment (Rx)</span>
                    <span className="text-[9px] font-normal text-gray-500 lowercase font-serif italic">prescribed medication logs</span>
                  </h3>
                  
                  {printingVisit.prescriptions && printingVisit.prescriptions[0]?.prescription_items?.length > 0 ? (
                    <div className="space-y-4">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-gray-400 text-gray-700">
                            <th className="py-2 font-bold w-1/3">Drug Name / ঔষধ</th>
                            <th className="py-2 font-bold">Dosage / মাত্রা</th>
                            <th className="py-2 font-bold">Freq / নিয়ম</th>
                            <th className="py-2 font-bold">Duration / সময়</th>
                            <th className="py-2 font-bold">Instructions / নির্দেশ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {printingVisit.prescriptions[0].prescription_items.map((item: any) => (
                            <tr key={item.id} className="border-b border-gray-100">
                              <td className="py-2.5 font-bold text-gray-900">{item.drug_name}</td>
                              <td className="py-2.5 text-gray-800">{item.dosage || "-"}</td>
                              <td className="py-2.5 text-gray-800">{item.frequency || "-"}</td>
                              <td className="py-2.5 text-gray-800">{item.duration || "-"}</td>
                              <td className="py-2.5 text-gray-800">{item.instructions || "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {printingVisit.prescriptions[0]?.notes && (
                        <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-200/60 mt-4 leading-relaxed whitespace-pre-line">
                          <strong>Rx Notes:</strong> {printingVisit.prescriptions[0].notes}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">No medications prescribed during this visit.</p>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Clinician Signature Stamp & Footer Area (Positioned absolutely at the bottom of the A4 container) */}
          <div className="absolute bottom-8 left-12 right-12">
            <div className="flex justify-end pr-8 mb-6 text-xs">
              <div className="text-center w-56 flex-shrink-0">
                <div className="h-14"></div> {/* Spacer for physical signature/stamp */}
                <div className="border-t border-black pt-1.5 font-bold uppercase tracking-wider text-[10px]">
                  Authorized Signature / চিকিৎসকের স্বাক্ষর
                </div>
                <div className="text-[10px] text-gray-600 mt-0.5 font-semibold">
                  {printingVisit.doctor?.full_name || staff.full_name}
                </div>
              </div>
            </div>

            {/* Clinic Letterfoot Footer Layout */}
            <div className="border-t border-black pt-4 flex justify-between items-center text-black">
              {/* Left Column: Speech Therapy */}
              <div className="w-1/3 text-left">
                <h4 className="text-[8px] font-extrabold text-black leading-none uppercase">
                  SPEECH THERAPY
                </h4>
                <h5 className="text-[7px] font-bold text-black leading-none mt-0.5 uppercase">
                  FOR CLEAR COMMUNICATION
                </h5>
                <h5 className="text-[7px] font-extrabold text-black leading-none mt-0.5 uppercase">
                  THE ENT CLINIC
                </h5>
                <p className="text-[7px] font-semibold text-gray-700 leading-tight mt-1">
                  Lochan Bairagi Road, Bilpar, Silchar-788001
                </p>
              </div>

              {/* Center Column: Vitruvian Man Logo */}
              <div className="w-1/3 flex justify-center">
                <img 
                  src="/footer_logo.png" 
                  alt="THE ENT CLINIC Logo" 
                  className="h-10 w-auto object-contain"
                />
              </div>

              {/* Right Column: Vertigo Clinic */}
              <div className="w-1/3 text-right">
                <h4 className="text-[8px] font-extrabold text-[#991B1B] leading-none uppercase">
                  VERTIGO & BALANCE CLINIC
                </h4>
                <h5 className="text-[7px] font-bold text-black leading-none mt-0.5 uppercase">
                  (FROM SPIN TO STABILITY)
                </h5>
                <p className="text-[7px] font-semibold text-gray-700 leading-tight mt-1">
                  Lochan Bairagi Road, Bilpar, Silchar-788001
                </p>
                <p className="text-[7px] font-semibold text-gray-700 leading-tight">
                  Mob: +91 94350 70156
                </p>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}

interface VisitCardProps {
  visit: any;
  patientId: string;
  staff: DbStaff;
  onPrint: (visit: any) => void;
  isFirst: boolean;
  onDelete: (visitId: string) => void;
  isDeleting: boolean;
  attachedFiles: any[];
  onDownloadFile: (file: any) => void;
  resolvingFileId: string | null;
}

/**
 * Clean isolated sub-component mapping single visit cards on the chronological history flow.
 */
function VisitCard({ 
  visit, 
  patientId, 
  staff, 
  onPrint, 
  isFirst, 
  onDelete, 
  isDeleting,
  attachedFiles,
  onDownloadFile,
  resolvingFileId
}: VisitCardProps) {
  const [activeTab, setActiveTab] = useState<"ear" | "nose" | "throat" | "other">("ear");

  const hasRx = visit.prescriptions && visit.prescriptions.length > 0 && visit.prescriptions[0]?.prescription_items?.length > 0;

  return (
    <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-2xl p-6 space-y-4 hover:border-[#0D9488]/30 transition-all duration-300">
      
      {/* Visit metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-sm font-bold text-slate-800 font-sans">
              Consultation on {new Date(visit.visit_date).toLocaleDateString("en-IN", { 
                day: "numeric", 
                month: "short", 
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              })}
            </span>
            {isFirst && (
              <span className="text-[9px] font-bold text-[#0D9488] bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-full font-mono uppercase">
                Latest
              </span>
            )}
          </div>
          <span className="text-xs text-[#64748B]">
            Attending: <span className="font-semibold text-[#0F172A]">{visit.doctor?.full_name || "Doctor"}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">

          {/* Print button shortcut */}
          {(hasRx || attachedFiles.some((file) => file.category === "observation")) && (
            <button
              onClick={() => onPrint(visit)}
              className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] hover:border-[#0D9488]/40 hover:text-[#0D9488] text-[#334155] px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Rx</span>
            </button>
          )}

          {/* Edit/Delete/Attach Consultation Actions (Admins & Doctors only) */}
          {(staff.role === "admin" || staff.role === "doctor") && (
            <>
              <Link
                href={`/patients/${patientId}/upload?visitId=${visit.id}`}
                className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] hover:border-[#0D9488]/40 hover:text-[#0D9488] text-[#334155] px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-[#0D9488]" />
                <span>Attach Report</span>
              </Link>

              <Link
                href={`/patients/${patientId}/visit/${visit.id}/edit`}
                className="flex items-center gap-1 bg-white border border-[#E2E8F0] hover:border-[#0D9488]/40 hover:text-[#0D9488] text-[#334155] px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
              >
                <Edit className="h-3 w-3 text-[#0D9488]" />
                <span>Edit</span>
              </Link>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    disabled={isDeleting}
                    className="flex items-center gap-1 bg-white border border-[#E2E8F0] hover:border-red-500/40 hover:text-red-400 text-[#334155] px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3 w-3 animate-spin text-red-500" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    )}
                    <span>Delete</span>
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-white border border-[#E2E8F0] text-slate-800 rounded-2xl p-6 max-w-sm shadow-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-slate-800 font-sans font-bold text-base flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      Delete Visit Consultation?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-[#64748B] text-xs leading-relaxed mt-2">
                      Are you sure you want to delete this consultation recorded on <span className="font-semibold text-slate-900">{new Date(visit.visit_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>? This will permanently delete the encounter findings, prescriptions, and all medicine items. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="mt-4 gap-2">
                    <AlertDialogCancel className="bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50 rounded-xl px-4 py-2 text-xs">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onDelete(visit.id)}
                      className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-xs font-bold border-0 animate-none"
                    >
                      Confirm Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
      </div>

      {/* Main clinical summaries */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {visit.chief_complaint && (
          <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
            <strong className="text-[#64748B] block mb-1 uppercase tracking-wider text-[9px] font-mono">Chief Complaint</strong>
            <p className="text-[#334155] leading-relaxed font-sans">{visit.chief_complaint}</p>
          </div>
        )}

        {visit.diagnosis && (
          <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl p-3.5">
            <strong className="text-[#64748B] block mb-1 uppercase tracking-wider text-[9px] font-mono">Clinical Diagnosis</strong>
            <p className="text-[#0F172A] leading-relaxed font-semibold">{visit.diagnosis}</p>
          </div>
        )}
      </div>

      {/* Structured findings tab menu */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-1 bg-slate-100 border border-[#E2E8F0] p-1 rounded-xl w-fit">
          {[
            { id: "ear", label: "Ear Findings" },
            { id: "nose", label: "Nose Findings" },
            { id: "throat", label: "Throat Findings" },
            { id: "other", label: "Other findings" }
          ].map((tab) => {
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${isTabActive ? "bg-[#0D9488] text-white" : "text-[#64748B] hover:text-[#0F172A]"}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab observations content */}
        <div className="bg-slate-50 border border-[#E2E8F0] rounded-2xl p-4 text-xs min-h-[70px]">
          {activeTab === "ear" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-widest font-mono block mb-1.5">Otoscopy & Ear Observations</span>
              <p className="text-[#334155] font-sans">{visit.ear_findings || "No specific ear findings logged."}</p>
            </div>
          )}
          {activeTab === "nose" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-widest font-mono block mb-1.5">Rhinoscopy & Nasal Observations</span>
              <p className="text-[#334155] font-sans">{visit.nose_findings || "No specific nasal findings logged."}</p>
            </div>
          )}
          {activeTab === "throat" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-widest font-mono block mb-1.5">Laryngoscopy & Oral Observations</span>
              <p className="text-[#334155] font-sans">{visit.throat_findings || "No specific throat/oral findings logged."}</p>
            </div>
          )}
          {activeTab === "other" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-widest font-mono block mb-1.5">General & Neck Observations</span>
              <p className="text-[#334155] font-sans">{visit.other_findings || "No general observations logged."}</p>
            </div>
          )}
        </div>
      </div>

      {/* Prescription drugs items */}
      {hasRx ? (
        <div className="bg-slate-50 border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
          <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-wider font-mono block border-b border-[#E2E8F0] pb-1.5">
            Prescribed Medications (Rx)
          </span>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs text-[#334155] min-w-[500px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] text-[10px] uppercase font-mono">
                  <th className="py-2 font-bold w-1/3">Drug Name</th>
                  <th className="py-2 font-bold">Dosage</th>
                  <th className="py-2 font-bold">Frequency</th>
                  <th className="py-2 font-bold">Duration</th>
                  <th className="py-2 font-bold">Instructions</th>
                </tr>
              </thead>
              <tbody>
                {visit.prescriptions[0].prescription_items.map((item: any) => (
                  <tr key={item.id} className="border-b border-[#E2E8F0] last:border-0 hover:bg-slate-100/50 transition-colors">
                    <td className="py-2.5 font-bold text-teal-700">{item.drug_name}</td>
                    <td className="py-2.5">{item.dosage || "-"}</td>
                    <td className="py-2.5">{item.frequency || "-"}</td>
                    <td className="py-2.5">{item.duration || "-"}</td>
                    <td className="py-2.5 text-[#64748B] italic text-[11px]">{item.instructions || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {visit.prescriptions[0].notes && (
            <div className="pt-2 border-t border-[#E2E8F0] text-[11px] text-[#64748B] font-sans">
              <strong>Notes:</strong> {visit.prescriptions[0].notes}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-50 border border-[#E2E8F0]/80 rounded-xl p-3.5 text-center text-xs text-[#64748B] font-sans italic">
          No medications prescribed during this consultation.
        </div>
      )}

      {/* Procedure and special advice */}
      {(visit.procedure_done || visit.advice || visit.follow_up_date) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
          
          {/* Procedure */}
          {visit.procedure_done && (
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-widest font-mono">Procedure Done</span>
              <p className="text-[#0F172A] font-bold leading-relaxed">{visit.procedure_done}</p>
            </div>
          )}

          {/* Advice & follow up */}
          {(visit.advice || visit.follow_up_date) && (
            <div className="space-y-1 sm:text-right">
              <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-widest font-mono">Special Advice & Follow-Up</span>
              <p className="text-[#334155] leading-relaxed font-sans">{visit.advice || "No specific advice logged."}</p>
              {visit.follow_up_date && (
                <span className="inline-block mt-1 text-[10px] text-[#0D9488] font-bold bg-teal-50 border border-teal-100/50 px-2.5 py-0.5 rounded-md font-mono">
                  Follow-up: {new Date(visit.follow_up_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              )}
            </div>
          )}

        </div>
      )}

      {/* Attached Files Section */}
      {attachedFiles.length > 0 && (
        <div className="mt-4 pt-3.5 border-t border-[#E2E8F0]/85">
          <span className="text-[9px] font-bold text-[#64748B] uppercase tracking-wider font-mono block mb-2">
            Attached Documents & Scans
          </span>
          <div className="flex flex-wrap gap-2">
            {attachedFiles.map((file) => {
              const isResolving = resolvingFileId === file.id;
              return (
                <div
                  key={file.id}
                  className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#0D9488]/30 px-3 py-2 rounded-lg text-xs transition-all duration-200"
                >
                  <FileText className="h-4 w-4 text-[#0D9488] flex-shrink-0" />
                  <span className="font-bold text-[#0F172A] max-w-[150px] truncate" title={file.file_name}>
                    {file.file_name}
                  </span>
                  <span className="text-[9px] font-bold text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-1.5 py-0.5 rounded font-mono uppercase">
                    {file.category}
                  </span>
                  <button
                    onClick={() => onDownloadFile(file)}
                    disabled={isResolving}
                    className="ml-2 text-[#0D9488] hover:text-[#0F766E] font-bold flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                  >
                    {isResolving ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>Preview</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
