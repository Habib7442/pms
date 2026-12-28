"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, Loader2 } from "lucide-react";

function SignInFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallbackUrl = searchParams.get("callbackUrl") || "/";
  const callbackUrl = rawCallbackUrl.startsWith("/") && !rawCallbackUrl.startsWith("//")
    ? rawCallbackUrl
    : "/";
  const errorParam = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "deactivated"
      ? "This staff account has been deactivated."
      : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    console.log("handleSubmit called. Email:", email);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
      });

      console.log("signIn response received:", res);

      if (res?.error) {
        console.error("signIn returned error:", res.error, res.code);
        // NextAuth reports every credentials failure as "CredentialsSignin"; the specific reason is in res.code
        if (res.code === "account_deactivated") {
          setError("This staff account has been deactivated.");
        } else if (res.code === "account_locked") {
          setError("Account has been temporarily locked due to multiple failed login attempts. Try again later.");
        } else if (res.error === "CredentialsSignin") {
          setError("Invalid email or password.");
        } else {
          setError(res.error);
        }
      } else {
        console.log("signIn successful, redirecting to callbackUrl:", callbackUrl);
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (err: any) {
      console.error("signIn thrown exception:", err);
      setError("An unexpected network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[400px] bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm space-y-6">
      
      {/* Logo Header */}
      <div className="flex flex-col items-center text-center space-y-3">
        <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488]">
          <Activity className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            ENT Clinic Silchar
          </h1>
          <p className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
            Patient Management Workspace
          </p>
        </div>
      </div>

      {/* Error Notification */}
      {error && (
        <div className="p-3.5 bg-[#FEF2F2] border border-[#FEF2F2]/20 text-[#B91C1C] rounded-xl text-xs font-semibold leading-relaxed">
          {error}
        </div>
      )}

      {/* Credentials Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-bold text-[#64748B] uppercase tracking-wide">
            Email Address
          </label>
          <input
            id="email"
            type="email"
            required
            disabled={loading}
            placeholder="name@clinic.local"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] text-sm focus:border-[#0D9488] focus:ring-1 focus:ring-[#0D9488] focus:outline-none transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-bold text-[#64748B] uppercase tracking-wide">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            disabled={loading}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] placeholder-[#94A3B8] text-sm focus:border-[#0D9488] focus:ring-1 focus:ring-[#0D9488] focus:outline-none transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-[#F1F5F9] disabled:text-[#94A3B8] text-white font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.05)]"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#94A3B8]" />
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign In</span>
          )}
        </button>
      </form>
    </div>
  );
}

export default function SignInForm() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 antialiased">
      <Suspense fallback={
        <div className="w-full max-w-[400px] bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm flex flex-col items-center justify-center space-y-4 min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-[#0D9488]" />
          <p className="text-sm text-[#64748B]">Loading Sign In...</p>
        </div>
      }>
        <SignInFormContent />
      </Suspense>

      {/* Compliance / Security Note */}
      <p className="mt-8 text-center text-xs text-[#94A3B8] max-w-xs">
        Secure local connection. Audited access compliant with India DPDP Act 2023.
      </p>
    </div>
  );
}
