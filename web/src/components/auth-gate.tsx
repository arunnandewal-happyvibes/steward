"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

/** Keeps the workspace behind a signed-in, email-verified account. Off when accounts aren't configured. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { enabled, loading, session, profile, verified } = useAuth();
  const ready = !enabled || (!loading && !!session && !!profile && verified);

  useEffect(() => {
    if (!enabled || loading) return;
    if (!session) router.replace("/sign-in");
    else if (profile && !verified) router.replace("/verify");
  }, [enabled, loading, session, profile, verified, router]);

  if (!ready) return <p role="status" className="p-6 text-sm text-muted">Checking your sign-in…</p>;
  return <>{children}</>;
}
