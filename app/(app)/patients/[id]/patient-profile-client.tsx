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
  Trash2
} from "lucide-react";
import { getPatientFileUrl, deletePatientFile, deleteVisit } from "@/actions/patients";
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
    // Let state register before firing print sheet
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const hasAllergies = patient.allergies && patient.allergies.trim().length > 0;

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: Top Demographic Cards */}
      <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 relative overflow-hidden">
        
        {/* Subtle grid accent background */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(139,92,246,0.04),rgba(255,255,255,0))] pointer-events-none"></div>

        <div className="relative space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#151f33]/60 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[rgba(139,92,246,0.08)] border border-[rgba(139,92,246,0.15)] flex items-center justify-center text-[#8b5cf6] flex-shrink-0">
                <User className="h-5.5 w-5.5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-zinc-100 font-sans tracking-tight">
                  {patient.full_name}
                </h1>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Created by {patient.creator?.full_name || "Receptionist"} on {new Date(patient.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
            </div>

            {/* Registration ID Monospace & Edit details trigger */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Registry ID:</span>
                <span className="font-mono text-xs font-bold text-violet-400 bg-violet-950/30 border border-violet-500/20 px-3 py-1 rounded-full">
                  {patient.registration_no || "N/A"}
                </span>
              </div>
              
              <Link
                href={`/patients/${patient.id}/edit`}
                className="flex items-center gap-1.5 bg-[#121c30]/50 border border-[#151f33] hover:border-[#8b5cf6]/40 hover:text-zinc-100 text-zinc-300 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
              >
                <Edit className="h-3 w-3 text-[#8b5cf6]" />
                <span>Edit Details</span>
              </Link>
            </div>
          </div>

          {/* Demographic grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm text-zinc-300">
            <div className="space-y-1 bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Age / Sex</span>
              <span className="font-semibold text-zinc-100">
                {patient.age_years !== null ? `${patient.age_years} Years` : "Age N/A"} 
                {patient.sex ? ` · ${patient.sex.toUpperCase()}` : ""}
              </span>
            </div>
            
            <div className="space-y-1 bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Phone Number</span>
              <span className="font-semibold text-zinc-100">{patient.phone || "No phone logged"}</span>
            </div>

            <div className="space-y-1 bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Guardian / Spouse</span>
              <span className="font-semibold text-zinc-100 truncate block" title={patient.guardian_name || undefined}>
                {patient.guardian_name || "No guardian listed"}
              </span>
            </div>

            <div className="space-y-1 bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Blood Group</span>
              <span className={`font-semibold ${patient.blood_group ? "text-violet-400 font-bold" : "text-zinc-400"}`}>
                {patient.blood_group || "Unknown"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-zinc-300">
            <div className="space-y-1 bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Residential Address</span>
              <span className="font-semibold text-zinc-100 leading-relaxed block" title={patient.address || undefined}>
                {patient.address || "No address details listed."}
              </span>
            </div>

            <div className="space-y-1 bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-3.5">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest font-mono block">Emergency Contact</span>
              <span className="font-semibold text-zinc-100 leading-relaxed block">
                {patient.emergency_contact || "No emergency details listed."}
              </span>
            </div>
          </div>

          {/* Known Allergies Warning indicator */}
          {hasAllergies ? (
            <div className="bg-amber-950/30 border border-amber-500/20 text-amber-400 p-4 rounded-xl text-xs font-bold flex items-center gap-3 animate-pulse">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
              <div>
                <span className="text-[10px] uppercase font-mono text-amber-500 block mb-0.5">CRITICAL CLINICAL ALERT - KNOWN ALLERGIES</span>
                <span className="text-zinc-200 text-sm font-bold">{patient.allergies}</span>
              </div>
            </div>
          ) : (
            <div className="bg-[#121c30]/20 border border-[#151f33] text-zinc-400 p-3 rounded-xl text-xs flex items-center gap-2">
              <Info className="h-4 w-4 text-zinc-500" />
              <span>No drug/food allergies logged. Always verify patient history before prescribing.</span>
            </div>
          )}

          {/* Admin Notes */}
          {patient.admin_notes && (
            <div className="bg-[#0b1220]/40 border border-[#151f33]/60 p-4 rounded-xl text-xs leading-relaxed text-zinc-400">
              <strong className="text-zinc-300 block mb-1">Administrative Notes:</strong>
              {patient.admin_notes}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Dynamic Timeline & Files Stack */}
      <div className="space-y-10">
        
        {/* LEFT COLUMN: Clinical Timeline Timeline (Full width) */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#151f33]/60 pb-3">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-[#8b5cf6]" />
              <span>Clinical Encounter timeline</span>
            </h2>
            
            {staff.role !== "receptionist" && (
              <Link
                href={`/patients/${patient.id}/visit/new`}
                className="flex items-center gap-1.5 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-[0_0_10px_rgba(139,92,246,0.15)] transition-all duration-200 cursor-pointer"
              >
                <span>Record New Visit</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          {/* Visual Gating for Receptionist */}
          {staff.role === "receptionist" ? (
            <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-5 my-4">
              <div className="flex items-center justify-center h-14 w-14 rounded-full bg-violet-950/20 border border-violet-500/20 text-[#8b5cf6]">
                <Lock className="h-7 w-7 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h4 className="font-extrabold text-zinc-100 text-base">Clinical Records Vault Gated</h4>
                <p className="text-zinc-400 text-xs max-w-sm mx-auto leading-relaxed">
                  Under standard clinic authorization rules and the Digital Personal Data Protection Act, detailed Ear, Nose, Throat diagnostic reports and active prescriptions are restricted to clinical practitioners (Doctors & Admins).
                </p>
              </div>
              <div className="text-[10px] text-zinc-500 font-mono bg-[#121c30]/20 px-3 py-1.5 rounded-lg border border-[#151f33]/40">
                ROLE SECURE: RECEPTIONIST
              </div>
            </div>
          ) : patient.visits && patient.visits.length === 0 ? (
            /* Empty encounters state */
            <div className="bg-[#070b12] border border-[#151f33] p-12 text-center rounded-2xl flex flex-col items-center justify-center space-y-4">
              <div className="flex items-center justify-center h-12 w-12 rounded-full bg-[#121c30]/40 border border-[#151f33]/60 text-zinc-400">
                <Clock className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-zinc-200 text-sm">No encounters recorded</h4>
                <p className="text-zinc-500 text-xs max-w-xs mx-auto">
                  Click the button above to record the initial Ear, Nose, and Throat physical examination for this patient.
                </p>
              </div>
            </div>
          ) : (
            /* Render full chronological visit list */
            <div className="space-y-6 relative pl-6 before:absolute before:inset-y-2 before:left-[11px] before:w-0.5 before:bg-[#151f33]">
              
              {patient.visits.map((visit: any, index: number) => {
                return (
                  <div key={visit.id} className="relative group">
                    
                    {/* Bullet marker */}
                    <div className="absolute -left-[20px] top-1.5 h-3 w-3 rounded-full bg-[#04060a] border-2 border-[#8b5cf6] z-10 group-hover:scale-110 transition-transform"></div>

                    <VisitCard 
                      visit={visit} 
                      patientId={patient.id}
                      staff={staff} 
                      onPrint={handlePrint} 
                      isFirst={index === 0} 
                      onDelete={handleDeleteVisit}
                      isDeleting={deletingVisitId === visit.id}
                    />
                  </div>
                );
              })}

            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Patient Files Widget (Full width) */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#151f33]/60 pb-3">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono flex items-center gap-2">
              <FolderOpen className="h-4.5 w-4.5 text-[#8b5cf6]" />
              <span>Reports & Files ({patient.patient_files?.length || 0})</span>
            </h2>
            
            <Link
              href={`/patients/${patient.id}/upload`}
              className="flex items-center gap-1.5 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-[0_0_10px_rgba(139,92,246,0.15)] transition-all duration-200 cursor-pointer"
            >
              <span>Upload Report</span>
              <Download className="h-3.5 w-3.5 text-white rotate-180" />
            </Link>
          </div>

          <div>
            {patient.patient_files && patient.patient_files.length === 0 ? (
              /* Empty files state - styled exactly like empty encounters state */
              <div className="bg-[#070b12] border border-[#151f33] p-12 text-center rounded-2xl flex flex-col items-center justify-center space-y-4">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-[#121c30]/40 border border-[#151f33]/60 text-zinc-400">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-zinc-200 text-sm">No files uploaded</h4>
                  <p className="text-zinc-500 text-xs max-w-xs mx-auto">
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
                      className="bg-[#070b12] border border-[#151f33] rounded-xl p-4 space-y-3 hover:border-zinc-800/80 transition-all duration-200"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-start gap-2.5 truncate">
                          <FileText className="h-4.5 w-4.5 text-[#8b5cf6] mt-0.5 flex-shrink-0" />
                          <div className="truncate">
                            <h4 className="text-xs font-bold text-zinc-200 truncate" title={file.file_name}>
                              {file.file_name}
                            </h4>
                            <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">
                              {file.file_size ? `${(file.file_size / 1024).toFixed(1)} KB` : "Size N/A"}
                            </span>
                          </div>
                        </div>

                        {/* Category tag */}
                        <span className="text-[9px] font-bold text-violet-400 bg-violet-950/20 border border-violet-500/20 px-2 py-0.5 rounded-md font-mono uppercase flex-shrink-0">
                          {file.category}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-[#151f33]/40 text-[10px] text-zinc-500">
                        <span>By {file.uploader?.full_name || "Staff"}</span>
                        
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleDownloadFile(file)}
                            disabled={isResolving || deletingFileId === file.id}
                            className="flex items-center gap-1 text-[#8b5cf6] hover:text-[#7c3aed] font-bold transition-colors cursor-pointer disabled:opacity-50"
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
                                  className="flex items-center gap-1 text-zinc-500 hover:text-red-400 font-bold transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  {deletingFileId === file.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin text-red-500" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" />
                                  )}
                                  <span>Delete</span>
                                </button>
                              </AlertDialogTrigger>
                              <AlertDialogContent className="bg-[#070b12] border border-[#151f33] text-zinc-100 rounded-2xl p-6 max-w-sm">
                                <AlertDialogHeader>
                                  <AlertDialogTitle className="text-zinc-100 font-sans font-bold text-base flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5 text-red-500" />
                                    Delete Document Permanently?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription className="text-zinc-400 text-xs leading-relaxed mt-2">
                                    Are you sure you want to delete <span className="font-semibold text-zinc-200">"{file.file_name}"</span>? This will permanently remove the file from cloud storage and delete all clinical records associated with it. This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="mt-4 gap-2">
                                  <AlertDialogCancel className="bg-[#121c30] border border-[#151f33] text-zinc-400 hover:text-zinc-200 hover:bg-[#121c30]/80 rounded-xl px-4 py-2 text-xs">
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
        <div className="hidden print:block fixed inset-0 bg-white text-black p-10 font-sans z-[9999] print-sheet">
          
          {/* Clinic Letterhead Header */}
          <div className="text-center border-b-2 border-black pb-4 mb-6">
            <h1 className="text-2xl font-black tracking-tight uppercase">THE ENT CLINIC SILCHAR</h1>
            <p className="text-xs text-gray-600 mt-1">
              Clinical Registry & ENT Specialist Services · Silchar, Assam, India
            </p>
            <p className="text-[10px] text-gray-500 font-mono">
              System ID: {patient.registration_no || "N/A"}
            </p>
          </div>

          {/* Patient Metadata Details */}
          <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-xs border-b border-gray-300 pb-4 mb-6">
            <div><strong>Patient Name:</strong> {patient.full_name}</div>
            <div className="text-right"><strong>Date:</strong> {new Date(printingVisit.visit_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
            <div><strong>Age / Sex:</strong> {patient.age_years !== null ? `${patient.age_years} Years` : "Age N/A"} / {patient.sex?.toUpperCase()}</div>
            <div className="text-right"><strong>Attending Doctor:</strong> {printingVisit.doctor?.full_name || staff.full_name}</div>
            <div><strong>Phone Number:</strong> {patient.phone || "N/A"}</div>
            {hasAllergies && (
              <div className="col-span-2 text-red-600 font-bold mt-1 uppercase text-[10px]">
                ⚠️ WARNING - KNOWN ALLERGIES: {patient.allergies}
              </div>
            )}
          </div>

          {/* Visit Diagnostics Summary */}
          <div className="space-y-3 mb-6 text-xs">
            {printingVisit.chief_complaint && (
              <div><strong>Chief Complaint:</strong> {printingVisit.chief_complaint}</div>
            )}
            {printingVisit.diagnosis && (
              <div><strong>Clinical Diagnosis:</strong> {printingVisit.diagnosis}</div>
            )}
            {printingVisit.procedure_done && (
              <div><strong>Procedure Performed:</strong> {printingVisit.procedure_done}</div>
            )}
          </div>

          {/* Rx (Prescription) Medicines Grid */}
          <div className="mb-8">
            <h3 className="text-sm font-bold border-b-2 border-gray-800 pb-1 mb-3 uppercase tracking-wider">
              Rx (Prescribed Medications)
            </h3>
            
            {printingVisit.prescriptions && printingVisit.prescriptions[0]?.prescription_items?.length > 0 ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-400">
                    <th className="py-2.5 font-bold w-1/3">Drug Name</th>
                    <th className="py-2.5 font-bold">Dosage</th>
                    <th className="py-2.5 font-bold">Frequency</th>
                    <th className="py-2.5 font-bold">Duration</th>
                    <th className="py-2.5 font-bold">Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {printingVisit.prescriptions[0].prescription_items.map((item: any) => (
                    <tr key={item.id} className="border-b border-gray-200">
                      <td className="py-2.5 font-bold">{item.drug_name}</td>
                      <td className="py-2.5">{item.dosage || "-"}</td>
                      <td className="py-2.5">{item.frequency || "-"}</td>
                      <td className="py-2.5">{item.duration || "-"}</td>
                      <td className="py-2.5">{item.instructions || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-gray-500 italic">No medications prescribed during this visit.</p>
            )}
          </div>

          {/* Advice & Signature Footer */}
          <div className="mt-12 flex justify-between items-start gap-12 text-xs">
            <div className="flex-1">
              {printingVisit.advice && (
                <div className="leading-relaxed">
                  <strong>Special Advice / Instructions:</strong>
                  <p className="text-gray-700 mt-1">{printingVisit.advice}</p>
                </div>
              )}
              {printingVisit.follow_up_date && (
                <div className="mt-3">
                  <strong>Follow-up Date:</strong> {new Date(printingVisit.follow_up_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </div>
              )}
            </div>

            <div className="text-center w-52 flex-shrink-0">
              <div className="h-16"></div> {/* Spacer for signature stamp */}
              <div className="border-t border-black pt-2 font-bold uppercase tracking-wider text-[10px]">
                Authorized Clinician Signature
              </div>
              <div className="text-[10px] text-gray-600 mt-0.5">
                {printingVisit.doctor?.full_name || staff.full_name}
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
}

/**
 * Clean isolated sub-component mapping single visit cards on the chronological history flow.
 */
function VisitCard({ visit, patientId, staff, onPrint, isFirst, onDelete, isDeleting }: VisitCardProps) {
  const [activeTab, setActiveTab] = useState<"ear" | "nose" | "throat" | "other">("ear");

  const hasRx = visit.prescriptions && visit.prescriptions.length > 0 && visit.prescriptions[0]?.prescription_items?.length > 0;

  return (
    <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 space-y-4 hover:border-[#8b5cf6]/20 transition-all duration-300">
      
      {/* Visit metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#151f33]/40 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-bold text-zinc-100 font-sans">
            Consultation on {new Date(visit.visit_date).toLocaleDateString("en-IN", { 
              day: "numeric", 
              month: "short", 
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit"
            })}
          </span>
          {isFirst && (
            <span className="text-[9px] font-bold text-[#8b5cf6] bg-[rgba(139,92,246,0.08)] border border-[rgba(139,92,246,0.15)] px-2 py-0.5 rounded-full font-mono uppercase">
              Latest
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-xs text-zinc-400 mr-1">
            Attending: <span className="font-semibold text-zinc-200">{visit.doctor?.full_name || "Doctor"}</span>
          </span>

          {/* Print button shortcut */}
          {hasRx && (
            <button
              onClick={() => onPrint(visit)}
              className="flex items-center gap-1.5 bg-[#121c30] border border-[#151f33] hover:border-[#8b5cf6]/40 hover:text-zinc-100 text-zinc-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Rx</span>
            </button>
          )}

          {/* Edit/Delete Consultation Actions (Admins & Doctors only) */}
          {(staff.role === "admin" || staff.role === "doctor") && (
            <>
              <Link
                href={`/patients/${patientId}/visit/${visit.id}/edit`}
                className="flex items-center gap-1 bg-[#121c30] border border-[#151f33] hover:border-[#8b5cf6]/40 hover:text-zinc-100 text-zinc-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer"
              >
                <Edit className="h-3 w-3 text-[#8b5cf6]" />
                <span>Edit</span>
              </Link>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    disabled={isDeleting}
                    className="flex items-center gap-1 bg-[#121c30] border border-[#151f33] hover:border-red-500/40 hover:text-red-400 text-zinc-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3 w-3 animate-spin text-red-500" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5 text-red-400" />
                    )}
                    <span>Delete</span>
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-[#070b12] border border-[#151f33] text-zinc-100 rounded-2xl p-6 max-w-sm">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-zinc-100 font-sans font-bold text-base flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      Delete Visit Consultation?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-zinc-400 text-xs leading-relaxed mt-2">
                      Are you sure you want to delete this consultation recorded on <span className="font-semibold text-zinc-200">{new Date(visit.visit_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>? This will permanently delete the encounter findings, prescriptions, and all medicine items. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="mt-4 gap-2">
                    <AlertDialogCancel className="bg-[#121c30] border border-[#151f33] text-zinc-400 hover:text-zinc-200 hover:bg-[#121c30]/80 rounded-xl px-4 py-2 text-xs">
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
          <div className="bg-[#0b1220]/20 border border-[#151f33]/40 rounded-xl p-3.5">
            <strong className="text-zinc-300 block mb-1 uppercase tracking-wider text-[9px] font-mono">Chief Complaint</strong>
            <p className="text-zinc-400 leading-relaxed font-sans">{visit.chief_complaint}</p>
          </div>
        )}

        {visit.diagnosis && (
          <div className="bg-[#0b1220]/20 border border-[#151f33]/40 rounded-xl p-3.5">
            <strong className="text-zinc-300 block mb-1 uppercase tracking-wider text-[9px] font-mono">Clinical Diagnosis</strong>
            <p className="text-zinc-400 leading-relaxed font-semibold">{visit.diagnosis}</p>
          </div>
        )}
      </div>

      {/* Structured findings tab menu */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-1 bg-[#0b1220]/50 border border-[#151f33]/40 p-1 rounded-xl w-fit">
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
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${isTabActive ? "bg-[#8b5cf6] text-white" : "text-zinc-400 hover:text-zinc-200"}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab observations content */}
        <div className="bg-[#0b1220]/15 border border-[#151f33]/40 rounded-2xl p-4 text-xs min-h-[70px]">
          {activeTab === "ear" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono block mb-1.5">Otoscopy & Ear Observations</span>
              <p className="text-zinc-300 font-sans">{visit.ear_findings || "No specific ear findings logged."}</p>
            </div>
          )}
          {activeTab === "nose" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono block mb-1.5">Rhinoscopy & Nasal Observations</span>
              <p className="text-zinc-300 font-sans">{visit.nose_findings || "No specific nasal findings logged."}</p>
            </div>
          )}
          {activeTab === "throat" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono block mb-1.5">Laryngoscopy & Oral Observations</span>
              <p className="text-zinc-300 font-sans">{visit.throat_findings || "No specific throat/oral findings logged."}</p>
            </div>
          )}
          {activeTab === "other" && (
            <div className="leading-relaxed">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono block mb-1.5">General & Neck Observations</span>
              <p className="text-zinc-300 font-sans">{visit.other_findings || "No general observations logged."}</p>
            </div>
          )}
        </div>
      </div>

      {/* Prescription drugs items */}
      {hasRx ? (
        <div className="bg-[#0b1220]/30 border border-[#151f33] rounded-2xl p-4 space-y-3">
          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono block border-b border-[#151f33] pb-1.5">
            Prescribed Medications (Rx)
          </span>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs text-zinc-300 min-w-[500px]">
              <thead>
                <tr className="border-b border-[#151f33]/60 text-zinc-500 text-[10px] uppercase font-mono">
                  <th className="py-2 font-bold w-1/3">Drug Name</th>
                  <th className="py-2 font-bold">Dosage</th>
                  <th className="py-2 font-bold">Frequency</th>
                  <th className="py-2 font-bold">Duration</th>
                  <th className="py-2 font-bold">Instructions</th>
                </tr>
              </thead>
              <tbody>
                {visit.prescriptions[0].prescription_items.map((item: any) => (
                  <tr key={item.id} className="border-b border-[#151f33]/40 last:border-0 hover:bg-[#121c30]/10 transition-colors">
                    <td className="py-2.5 font-bold text-zinc-200">{item.drug_name}</td>
                    <td className="py-2.5">{item.dosage || "-"}</td>
                    <td className="py-2.5">{item.frequency || "-"}</td>
                    <td className="py-2.5">{item.duration || "-"}</td>
                    <td className="py-2.5 text-zinc-400 italic text-[11px]">{item.instructions || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {visit.prescriptions[0].notes && (
            <div className="pt-2 border-t border-[#151f33]/40 text-[11px] text-zinc-500 font-sans">
              <strong>Notes:</strong> {visit.prescriptions[0].notes}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#0b1220]/10 border border-[#151f33]/20 rounded-xl p-3.5 text-center text-xs text-zinc-500 font-sans italic">
          No medications prescribed during this consultation.
        </div>
      )}

      {/* Procedure and special advice */}
      {(visit.procedure_done || visit.advice || visit.follow_up_date) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
          
          {/* Procedure */}
          {visit.procedure_done && (
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Procedure Done</span>
              <p className="text-zinc-300 font-bold leading-relaxed">{visit.procedure_done}</p>
            </div>
          )}

          {/* Advice & follow up */}
          {(visit.advice || visit.follow_up_date) && (
            <div className="space-y-1 sm:text-right">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest font-mono">Special Advice & Follow-Up</span>
              <p className="text-zinc-300 leading-relaxed font-sans">{visit.advice || "No specific advice logged."}</p>
              {visit.follow_up_date && (
                <span className="inline-block mt-1 text-[10px] text-violet-400 font-bold bg-violet-950/20 border border-violet-500/20 px-2.5 py-0.5 rounded-md font-mono">
                  Follow-up: {new Date(visit.follow_up_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              )}
            </div>
          )}

        </div>
      )}

    </div>
  );
}
