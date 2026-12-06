"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthFrame, ErrorNote } from "@/components/auth-ui";
import { useAuth } from "@/lib/auth";

/** Where Google sends people back. The sign-in library finishes the exchange, then we route on. */
export default function AuthCallbackPage() {
  const router = useRouter();
  const { loading, session, profile, verified } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search + window.location.hash.replace(/^#/, "&"));
    const e = params.get("error_description") ?? params.get("error");
    if (e) setError(e);
  }, []);

  useEffect(() => {
    if (error || loading) return;
    if (!session) {
      const t = setTimeout(() => router.replace("/sign-in"), 4000);
      return () => clearTimeout(t);
    }
    if (profile) router.replace(verified ? "/home" : "/verify");
  }, [error, loading, session, profile, verified, router]);

  return (
    <AuthFrame>
      <div className="rounded-lg border border-mist bg-white p-6 sm:p-8">
        <h2 className="font-serif text-[28px] leading-9">{error ? "Sign-in didn’t finish" : "Signing you in…"}</h2>
        {error ? (
          <div className="mt-4 space-y-4">
            <ErrorNote>{error}</ErrorNote>
            <Link href="/sign-in" className="inline-block text-sm font-semibold text-forest underline">Back to sign-in</Link>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Finishing your Google sign-in.</p>
        )}
      </div>
    </AuthFrame>
  );
}
