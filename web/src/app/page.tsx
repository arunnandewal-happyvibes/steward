"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Sends visitors to sign-in. Done in the browser so the app can be served as static files. */
export default function Index() {
  const router = useRouter();
  useEffect(() => router.replace("/sign-in"), [router]);
  return <p className="p-6 text-sm text-muted">Opening Steward…</p>;
}
