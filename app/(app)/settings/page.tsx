import { requireStaff } from "@/lib/auth";
import { UserButton } from "@clerk/nextjs";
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
                Profile Settings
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
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-100 font-sans flex items-center gap-2.5">
            <UserCog className="h-6 w-6 text-[#8b5cf6]" />
            <span>Manage Your Profile</span>
          </h1>
          <p className="text-sm text-zinc-400">
            View your clinical credentials and modify your registered profile display name.
          </p>
        </div>

        <SettingsForm staff={staff} />
      </main>
    </div>
  );
}
