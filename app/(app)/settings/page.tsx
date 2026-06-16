import { requireStaff } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft, UserCog } from "lucide-react";
import { SettingsForm } from "./settings-form";

export const metadata = {
  title: "Staff Profile Settings | ENT Clinic Silchar",
  description: "Manage your clinic staff profile settings and credentials.",
};

export default async function SettingsPage() {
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
              Profile Settings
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
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] font-sans flex items-center gap-2.5">
            <UserCog className="h-6 w-6 text-[#0D9488]" />
            <span>Manage Your Profile</span>
          </h1>
          <p className="text-sm text-[#64748B]">
            View your clinical credentials and modify your registered profile display name.
          </p>
        </div>

        <SettingsForm staff={staff} />
      </main>
    </div>
  );
}
