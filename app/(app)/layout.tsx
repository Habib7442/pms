import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";
import { AuthStoreInitializer } from "@/components/auth-store-initializer";
import { DEMO_MODE } from "@/lib/demo/config";
import { DemoBanner } from "@/components/demo/demo-pages";

export const dynamic = "force-dynamic";

/**
 * Protected App Router Layout.
 * Performs session check and handles client-side Zustand store hydration.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/sign-in");
  }

  if (!staff.is_active) {
    redirect("/sign-in?error=deactivated");
  }

  // Serialize properties to cross the server-client boundary safely
  const serializedStaff = {
    id: staff.id,
    name: staff.full_name,
    email: staff.email,
    role: staff.role,
    mustChangePassword: staff.must_change_password ?? false,
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#334155] antialiased overflow-hidden">
      {/* Initialise global Zustand auth store on the client side */}
      <AuthStoreInitializer user={serializedStaff} />

      {/* Left Sidebar Menu */}
      <Sidebar staff={staff as any} />

      {/* Right Content Panel */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#F8FAFC]">
        {DEMO_MODE && <DemoBanner />}
        {children}
      </div>
    </div>
  );
}
