import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/lib/auth";
import SignInForm from "./sign-in-form";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const staff = await getCurrentStaff();
  
  if (staff && staff.is_active) {
    redirect("/");
  }

  return <SignInForm />;
}
