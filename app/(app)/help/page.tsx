import { requireStaff } from "@/lib/auth";
import Link from "next/link";
import { 
  ArrowLeft, 
  HelpCircle, 
  BookOpen, 
  ShieldAlert, 
  UserCheck, 
  Mail, 
  PhoneCall
} from "lucide-react";

export const metadata = {
  title: "Help & Support Hub | ENT Clinic Silchar",
  description: "Clinic user guides, role-based authorization scopes, and data compliance guidelines.",
};

export default async function HelpPage() {
  // 1. Enforce active staff authentication
  const staff = await requireStaff();

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#334155]">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#E2E8F0] bg-white sticky top-0 z-50 flex items-center px-6 justify-between shadow-xs flex-shrink-0">
        <div className="flex items-center gap-6">
          <Link 
            href="/" 
            className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-colors group"
          >
            <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-sm font-bold tracking-wide leading-none">Back to Dashboard</span>
          </Link>
          
          <div className="h-4 w-px bg-[#E2E8F0]"></div>
          
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] font-sans leading-none">
              Help & Support
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex flex-col text-right hidden sm:flex gap-1.5">
            <span className="text-xs font-bold text-[#0F172A] leading-none">{staff.full_name}</span>
            <span className="text-[10px] text-[#0D9488] uppercase tracking-wider font-mono font-bold leading-none">
              {staff.role}
            </span>
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-4xl w-full mx-auto space-y-8 animate-fade-in">
        
        {/* Intro */}
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] font-sans flex items-center gap-2.5">
            <HelpCircle className="h-6 w-6 text-[#0D9488]" />
            <span>Clinic Knowledge Base & Help Desk</span>
          </h1>
          <p className="text-sm text-[#64748B]">
            Welcome to the support hub. Find operating guides, check permission structures, or learn about data protection standards.
          </p>
        </div>

        {/* SECTION 1: Clinic User Guide */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 relative overflow-hidden shadow-xs">
          <div className="absolute top-[-50%] right-[-20%] w-[350px] h-[350px] rounded-full bg-teal-600/[0.01] blur-3xl pointer-events-none" />
          
          <div className="relative space-y-4">
            <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-[#0D9488]" />
              <span>1. Application Operating Manual</span>
            </h3>

            <div className="space-y-4 text-sm text-[#334155] leading-relaxed">
              <div className="space-y-1.5">
                <h4 className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]"></span>
                  Patient Lookup
                </h4>
                <p className="text-xs text-[#64748B] pl-3">
                  Click the <strong className="text-[#334155]">Patients</strong> menu item or the <strong className="text-[#334155]">Open Search Hub</strong> button. You can search instantly by patient name, mobile number, or registration ID (e.g. <code className="text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-1.5 py-0.5 rounded font-mono">ENT-2026-0001</code>). The database index handles spelling mistakes automatically.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]"></span>
                  Recording Clinical Encounters
                </h4>
                <p className="text-xs text-[#64748B] pl-3">
                  Under a patient profile, select <strong className="text-[#334155]">Record New Visit</strong> (restricted to Doctors & Admins). Document physical examinations divided into Ear, Nose, Throat, and General observations. Use the dynamic builder on the right to prescribe medications.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]"></span>
                  Prescription Printing (Rx)
                </h4>
                <p className="text-xs text-[#64748B] pl-3">
                  Consultation cards containing active medications display a <strong className="text-[#334155]">Print Rx</strong> button. Clicking it triggers a print layout. The page automatically hides navigation menus and exports a clean physical sheet with standard clinic letterheads.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]"></span>
                  Diagnostic Report Uploads
                </h4>
                <p className="text-xs text-[#64748B] pl-3">
                  Under the <strong className="text-[#334155]">Reports & Files</strong> section of a patient’s profile, clinic staff can upload PDF reports or image files (up to 15MB) like audiography results or clinical scans. Files are stored securely on the local database and server storage.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Role Permissions Guide */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 relative overflow-hidden shadow-xs">
          <div className="absolute top-[-50%] right-[-20%] w-[350px] h-[350px] rounded-full bg-teal-600/[0.01] blur-3xl pointer-events-none" />
          
          <div className="relative space-y-4">
            <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
              <UserCheck className="h-4.5 w-4.5 text-[#0D9488]" />
              <span>2. Role Authorization Matrices</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Receptionist */}
              <div className="bg-slate-50/50 border border-[#E2E8F0] rounded-xl p-4 space-y-2">
                <span className="font-bold text-slate-700 block uppercase tracking-wider font-mono">Receptionist</span>
                <ul className="space-y-1.5 text-[#64748B] list-disc list-inside">
                  <li>Register new patients</li>
                  <li>Update demographics</li>
                  <li>Upload scan reports</li>
                  <li>Cannot view visit timeline</li>
                  <li>Cannot view prescriptions</li>
                </ul>
              </div>

              {/* Doctor */}
              <div className="bg-[#F0FDFA]/30 border border-teal-100 rounded-xl p-4 space-y-2">
                <span className="font-bold text-[#0D9488] block uppercase tracking-wider font-mono">Doctor / Clinician</span>
                <ul className="space-y-1.5 text-teal-800 list-disc list-inside">
                  <li>Full patient file access</li>
                  <li>Record clinical visits</li>
                  <li>Manage prescriptions</li>
                  <li>Edit clinical visits</li>
                  <li>Delete clinical visits</li>
                </ul>
              </div>

              {/* Admin */}
              <div className="bg-violet-50/30 border border-violet-100 rounded-xl p-4 space-y-2">
                <span className="font-bold text-violet-700 block uppercase tracking-wider font-mono">System Administrator</span>
                <ul className="space-y-1.5 text-violet-800 list-disc list-inside">
                  <li>All Doctor credentials</li>
                  <li>Create and manage staff accounts</li>
                  <li>Toggle staff active status</li>
                  <li>Delete uploads permanently</li>
                  <li>Access audit history logs</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: DPDP Compliance Notice */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 relative overflow-hidden shadow-xs">
          <div className="relative space-y-4">
            <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-widest font-mono border-b border-[#E2E8F0] pb-2.5 flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-[#0D9488]" />
              <span>3. Data Privacy Compliance Standards</span>
            </h3>

            <div className="space-y-3.5 text-xs text-[#64748B] leading-relaxed">
              <p>
                In compliance with the <strong className="text-[#334155]">Digital Personal Data Protection (DPDP) Act, 2023</strong> of India, this clinic system operates under strict legal requirements:
              </p>
              <ul className="space-y-2 list-disc list-inside pl-2">
                <li>
                  <strong className="text-[#334155]">Mandatory Consent:</strong> New patient records require explicit checking of the consent validation checkbox. Patient demographic details must not be processed without prior consent verification.
                </li>
                <li>
                  <strong className="text-[#334155]">Immutable Audit Logging:</strong> Critical events (demographics creation, visit entries, deletions, profile settings updates) write permanent records to the database <code className="text-[#0D9488] bg-[#F0FDFA] border border-[#CCFBF1] px-1.5 py-0.5 rounded font-mono">audit_log</code> detailing who performed the action, which cannot be modified or cleared by any staff member.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* SECTION 4: Technical Helpdesk */}
        <div className="bg-slate-50 border border-[#E2E8F0] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
          <div className="space-y-1">
            <h4 className="font-bold text-[#0F172A] flex items-center gap-2 text-sm">
              <PhoneCall className="h-4.5 w-4.5 text-[#0D9488]" />
              Need Technical Assistance?
            </h4>
            <p className="text-xs text-[#64748B] leading-relaxed max-w-md">
              If you notice discrepancies in permissions, encounter network errors, or need to reset a staff member's password, contact the clinic tech support.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-xs font-mono w-full sm:w-auto">
            <div className="flex items-center gap-2 text-[#334155] bg-white border border-[#E2E8F0] px-3.5 py-2 rounded-xl">
              <Mail className="h-4 w-4 text-[#0D9488]" />
              <span>admin@entclinicsilchar.in</span>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
