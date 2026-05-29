import { SignIn } from "@clerk/nextjs";
import { Activity } from "lucide-react";

export default function SignInPage() {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2 bg-[#04060a]">
      {/* Left panel: Premium Clinical Brand Highlights */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#070b12] to-[#04060a] border-r border-[#151f33] relative overflow-hidden">
        {/* Decorative backdrop gradients */}
        <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-[radial-gradient(circle,rgba(20,184,166,0.06)_0%,rgba(0,0,0,0)_70%)]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,0.08)_0%,rgba(0,0,0,0)_70%)]" />

        {/* Top Header */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-[rgba(20,184,166,0.1)] border border-[rgba(20,184,166,0.2)]">
            <Activity className="h-5 w-5 text-[#14b8a6]" />
          </div>
          <span className="text-lg font-semibold tracking-wider text-zinc-100 font-sans">
            ENT CLINIC SILCHAR
          </span>
        </div>

        {/* Core Message */}
        <div className="max-w-md relative z-10 my-auto">
          <h1 className="text-4xl font-bold tracking-tight text-white leading-tight mb-4">
            Patient Management <br />
            <span className="text-[#14b8a6]">Secure Workspace</span>
          </h1>
          <p className="text-zinc-400 text-lg leading-relaxed mb-8">
            Access secure diagnostic histories, ENT structured clinical encounters, prescriptions, and lab audiometry records.
          </p>
          <div className="flex flex-col gap-4 text-sm text-zinc-500">
            <div className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#14b8a6]" />
              <span>Full compliance with India DPDP Act 2023</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3b82f6]" />
              <span>Row-Level Security enforced at database boundary</span>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="text-xs text-zinc-600 relative z-10">
          &copy; {new Date().getFullYear()} ENT Clinic Silchar. All rights reserved.
        </div>
      </div>

      {/* Right panel: Gated Sign-In Interface */}
      <div className="flex items-center justify-center p-6 relative">
        {/* Subtle glowing spot behind Clerk Form */}
        <div className="absolute w-[300px] h-[300px] rounded-full bg-[#14b8a6]/[0.02] blur-3xl" />
        <div className="relative z-10">
          <SignIn
            appearance={{
              elements: {
                card: "bg-[#070b12] border border-[#151f33] shadow-2xl rounded-2xl",
                headerTitle: "text-zinc-100 font-sans text-2xl font-bold",
                headerSubtitle: "text-zinc-400",
                socialButtonsBlockButton: "bg-[#0b1220] border border-[#151f33] text-zinc-200 hover:bg-[#121c30] transition-colors",
                formButtonPrimary: "bg-[#3b82f6] hover:bg-[#2563eb] text-white font-medium py-2 rounded-lg transition-colors",
                footerActionText: "text-zinc-500",
                footerActionLink: "text-[#3b82f6] hover:text-[#2563eb]",
                formFieldLabel: "text-zinc-400 font-medium text-sm",
                formFieldInput: "bg-[#0b1220] border border-[#151f33] text-zinc-100 rounded-lg focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]",
                identityPreviewText: "text-zinc-200",
                identityPreviewEditButton: "text-[#3b82f6]",
                formFieldSuccessText: "text-[#14b8a6]",
                formFieldErrorText: "text-red-400",
                dividerLine: "bg-[#151f33]",
                dividerText: "text-zinc-600",
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}
