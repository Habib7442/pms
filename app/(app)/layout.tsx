import { redirect } from "next/navigation";
import { syncStaff } from "@/actions/staff";
import { Sidebar } from "@/components/sidebar";
import { DbStaff } from "@/lib/auth";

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
    <div className="flex min-h-screen bg-[#04060a] text-zinc-100 antialiased overflow-hidden">
      {/* Left Sidebar Menu */}
      <Sidebar staff={result.data as DbStaff} />

      {/* Right Content Panel */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#04060a]">
        {children}
      </div>
    </div>
  );
}
