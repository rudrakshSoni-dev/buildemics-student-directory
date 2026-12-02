import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, googleEnabled } from "@/lib/auth";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Create your profile", robots: { index: false } };

export default async function SignupPage() {
  if ((await auth())?.user) redirect("/dashboard");
  return <AuthForm mode="signup" googleEnabled={googleEnabled} />;
}
