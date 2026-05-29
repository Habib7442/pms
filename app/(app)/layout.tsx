import { redirect } from "next/navigation";
import { syncStaff } from "@/actions/staff";
import { Sidebar } from "@/components/sidebar";

/**
 * Protected App Router Layout.
 * Combines Clerk-to-Supabase user syncing with the Clinical Navigation Sidebar.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const result = await syncStaff();

  if (!result.success) {
    console.error("Staff database synchronization failed:", result.error);
    
    if (result.error === "This staff account has been deactivated") {
      redirect("/sign-in?error=deactivated");
    }
    
    redirect("/sign-in");
  }

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-800 antialiased overflow-hidden">
      {/* Left Sidebar Menu */}
      <Sidebar activePath="dashboard" />

      {/* Right Content Panel */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
