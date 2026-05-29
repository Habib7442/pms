import { redirect } from "next/navigation";
import { syncStaff } from "@/actions/staff";

/**
 * Global Gated Application Layout for clinical workspace routes.
 * Ensures that staff profiles are synced on each load, and blocks deactivated staff.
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
      // Redirect with specific query parameter so the login screen can show a clear message
      redirect("/sign-in?error=deactivated");
    }
    
    redirect("/sign-in");
  }

  return (
    <div className="flex flex-col flex-1">
      {children}
    </div>
  );
}
