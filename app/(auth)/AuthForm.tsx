"use client";
import Link from "next/link";
import { useActionState } from "react";
import { googleAction, loginAction, signupAction, type AuthState } from "./actions";

export function AuthForm({ mode, googleEnabled, demo }: { mode: "login" | "signup"; googleEnabled: boolean; demo?: { email: string; password: string } }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? loginAction : signupAction, undefined);
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-semibold">{mode === "login" ? "Welcome back" : "Create your student profile"}</h1>
        <p className="mt-1.5 text-[15px] text-ink-muted">
          {mode === "login" ? "Log in to manage your directory profile." : "Upload your resume and let AI draft your profile card. Nothing is public until you opt in."}
        </p>

        {googleEnabled && (
          <>
            <form action={googleAction} className="mt-6">
              <button className="btn btn-outline w-full">
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8l4-3Z" />
                  <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
                </svg>
                Continue with Google
              </button>
            </form>
            <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wider text-ink-muted">
              <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}

        <form action={action} className={`space-y-4 ${googleEnabled ? "" : "mt-6"}`}>
          {mode === "signup" && (
            <div>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" name="name" required autoComplete="name" className="field" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" defaultValue={demo?.email} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : 1}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              defaultValue={demo?.password}
              className="field"
            />
          </div>
          {state?.error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          )}
          <button disabled={pending} className="btn btn-primary w-full">
            {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>

        {demo && mode === "login" && (
          <p className="mt-4 rounded-xl bg-lavender px-3 py-2 text-[13px] text-deep">
            Reviewer test login is pre-filled: <b>{demo.email}</b> / <b>{demo.password}</b>
          </p>
        )}

        <p className="mt-6 text-center text-sm text-ink-muted">
          {mode === "login" ? (
            <>
              New here? <Link href="/signup" className="font-semibold text-spark">Create a profile</Link>
            </>
          ) : (
            <>
              Already have an account? <Link href="/login" className="font-semibold text-spark">Log in</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
