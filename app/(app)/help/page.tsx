import { requireStaff } from "@/lib/auth";
import Link from "next/link";
import { 
  ArrowLeft, 
  HelpCircle, 
  BookOpen, 
  ShieldAlert, 
  UserCheck, 
  Mail, 
  FileText, 
  Activity,
  PhoneCall
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export const metadata = {
  title: "Help & Support Hub | ENT Clinic Silchar",
  description: "Clinic user guides, role-based authorization scopes, and data compliance guidelines.",
};

export default async function HelpPage() {
  // 1. Enforce active staff authentication
  const staff = await requireStaff();

  return (
    <div className="flex flex-col min-h-screen bg-[#04060a] text-zinc-100">
      {/* Top Header Panel */}
      <header className="h-20 border-b border-[#151f33] bg-[#070b12] sticky top-0 z-50 flex items-center">
        <div className="max-w-7xl w-full mx-auto px-8 py-[13px] flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link 
              href="/" 
              className="flex items-center gap-2 text-zinc-400 hover:text-zinc-200 transition-colors group"
            >
              <ArrowLeft className="h-4.5 w-4.5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-sm font-bold tracking-wide">Back to Dashboard</span>
            </Link>
            
            <div className="h-4 w-px bg-[#151f33]"></div>
            
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight text-zinc-100 font-sans">
                Help & Support
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex flex-col text-right hidden sm:flex gap-1.5">
              <span className="text-xs font-bold text-zinc-200">{staff.full_name}</span>
              <span className="text-[10px] text-[#8b5cf6] uppercase tracking-wider font-mono font-bold">
                {staff.role}
              </span>
            </div>
            <UserButton 
              appearance={{
                elements: {
                  userButtonAvatarBox: "h-9 w-9 border border-[#151f33] hover:scale-102 transition-transform"
                }
              }} 
            />
          </div>
        </div>
      </header>

      {/* Main Panel Content */}
      <main className="flex-1 p-8 max-w-4xl w-full mx-auto space-y-8">
        
        {/* Intro */}
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 font-sans flex items-center gap-2.5">
            <HelpCircle className="h-6 w-6 text-[#8b5cf6]" />
            <span>Clinic Knowledge Base & Help Desk</span>
          </h1>
          <p className="text-sm text-zinc-400">
            Welcome to the support hub. Find operating guides, check permission structures, or learn about data protection standards.
          </p>
        </div>

        {/* SECTION 1: Clinic User Guide */}
        <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(139,92,246,0.03),rgba(255,255,255,0))] pointer-events-none"></div>
          
          <div className="relative space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2.5 flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-[#8b5cf6]" />
              <span>1. Application Operating Manual</span>
            </h3>

            <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
              <div className="space-y-1.5">
                <h4 className="font-bold text-zinc-200 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8b5cf6]"></span>
                  Fuzzy Patient Lookup
                </h4>
                <p className="text-xs text-zinc-400 pl-3">
                  Click the <strong className="text-zinc-200">Patients</strong> menu item or the <strong className="text-zinc-200">Open Search Hub</strong> button. You can search instantly by patient name, mobile number, or registration ID (e.g. <code className="text-violet-400 bg-violet-950/20 px-1.5 py-0.5 rounded font-mono">ENT-2026-0001</code>). The database index handles spelling mistakes automatically.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-zinc-200 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8b5cf6]"></span>
                  Recording Clinical Encounters
                </h4>
                <p className="text-xs text-zinc-400 pl-3">
                  Under a patient profile, select <strong className="text-zinc-200">Record New Visit</strong> (restricted to Doctors & Admins). Document physical examinations divided into Ear, Nose, Throat, and General observations. Use the dynamic builder on the right to prescribe medications.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-zinc-200 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8b5cf6]"></span>
                  Prescription Printing (Rx)
                </h4>
                <p className="text-xs text-zinc-400 pl-3">
                  Consultation cards containing active medications display a <strong className="text-zinc-200">Print Rx</strong> button. Clicking it triggers a print layout. The page automatically hides navigation menus and exports a clean physical sheet with standard clinic letterheads.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-zinc-200 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8b5cf6]"></span>
                  Diagnostic Report Uploads
                </h4>
                <p className="text-xs text-zinc-400 pl-3">
                  Under the <strong className="text-zinc-200">Reports & Files</strong> section of a patient’s profile, clinic staff can upload PDF reports or image files (up to 15MB) like audiography results or clinical scans. Files are stored securely in cloud-bucket repositories.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Role Permissions Guide */}
        <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(139,92,246,0.03),rgba(255,255,255,0))] pointer-events-none"></div>
          
          <div className="relative space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2.5 flex items-center gap-2">
              <UserCheck className="h-4.5 w-4.5 text-[#8b5cf6]" />
              <span>2. Role Authorization Matrices</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Receptionist */}
              <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-4 space-y-2">
                <span className="font-bold text-[#8b5cf6] block uppercase tracking-wider font-mono">Receptionist</span>
                <ul className="space-y-1.5 text-zinc-400 list-disc list-inside">
                  <li>Register new patients</li>
                  <li>Update demographics</li>
                  <li>Upload scan reports</li>
                  <li>Cannot view visit timeline</li>
                  <li>Cannot view prescriptions</li>
                </ul>
              </div>

              {/* Doctor */}
              <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-4 space-y-2">
                <span className="font-bold text-[#8b5cf6] block uppercase tracking-wider font-mono">Doctor / Clinician</span>
                <ul className="space-y-1.5 text-zinc-400 list-disc list-inside">
                  <li>Full patient file access</li>
                  <li>Record clinical visits</li>
                  <li>Manage prescriptions</li>
                  <li>Edit clinical visits</li>
                  <li>Delete clinical visits</li>
                </ul>
              </div>

              {/* Admin */}
              <div className="bg-[#0b1220]/25 border border-[#151f33]/30 rounded-xl p-4 space-y-2">
                <span className="font-bold text-[#8b5cf6] block uppercase tracking-wider font-mono">System Administrator</span>
                <ul className="space-y-1.5 text-zinc-400 list-disc list-inside">
                  <li>All Doctor credentials</li>
                  <li>Invite clinic staff users</li>
                  <li>Toggle staff active status</li>
                  <li>Delete uploads permanently</li>
                  <li>Access audit history logs</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: DPDP Compliance Notice */}
        <div className="bg-[#070b12] border border-[#151f33] rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(139,92,246,0.03),rgba(255,255,255,0))] pointer-events-none"></div>
          
          <div className="relative space-y-4">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono border-b border-[#151f33] pb-2.5 flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-[#8b5cf6]" />
              <span>3. Data Privacy Compliance Standards</span>
            </h3>

            <div className="space-y-3.5 text-xs text-zinc-400 leading-relaxed">
              <p>
                In compliance with the <strong className="text-zinc-200">Digital Personal Data Protection (DPDP) Act, 2023</strong> of India, this clinic system operates under strict legal requirements:
              </p>
              <ul className="space-y-2 list-disc list-inside pl-2">
                <li>
                  <strong className="text-zinc-200">Mandatory Consent:</strong> New patient records require explicit checking of the consent validation checkbox. Patient demographic details must not be processed without prior consent verification.
                </li>
                <li>
                  <strong className="text-zinc-200">Immutable Audit Logging:</strong> Critical events (demographics creation, visit entries, deletions, profile settings updates) write permanent records to the database <code className="text-violet-400 bg-violet-950/20 px-1.5 py-0.5 rounded font-mono">audit_log</code> detailing who performed the action, which cannot be modified or cleared by any staff member.
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* SECTION 4: Technical Helpdesk */}
        <div className="bg-[#0b1220]/30 border border-[#151f33] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="font-bold text-zinc-200 flex items-center gap-2 text-sm">
              <PhoneCall className="h-4.5 w-4.5 text-[#8b5cf6]" />
              Need Technical Assistance?
            </h4>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-md">
              If you notice discrepancies in permissions, encounter network errors, or need to reactivate a staff member, contact the system administrator.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-xs font-mono w-full sm:w-auto">
            <div className="flex items-center gap-2 text-zinc-300 bg-[#070b12] border border-[#151f33] px-3.5 py-2 rounded-xl">
              <Mail className="h-4 w-4 text-[#8b5cf6]" />
              <span>admin@entclinicsilchar.in</span>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
