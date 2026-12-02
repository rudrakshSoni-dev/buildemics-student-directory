import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth, googleEnabled } from "@/lib/auth";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage() {
  if ((await auth())?.user) redirect("/dashboard");
  const demo = process.env.DEMO_EMAIL && process.env.DEMO_PASSWORD ? { email: process.env.DEMO_EMAIL, password: process.env.DEMO_PASSWORD } : undefined;
  return <AuthForm mode="login" googleEnabled={googleEnabled} demo={demo} />;
}
