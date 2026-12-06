"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail, MailCheck } from "lucide-react";
import { AuthFrame, CodeInput, ErrorNote } from "@/components/auth-ui";
import { Button } from "@/components/ui";
import { useAuth } from "@/lib/auth";

const EMPTY = Array<string>(6).fill("");

/** One-time email verification for accounts created with Google: Steward emails a code and checks it. */
export default function VerifyPage() {
  const router = useRouter();
  const { enabled, loading, session, profile, verified, sendCode, verifyCode, signOut } = useAuth();
  const [sent, setSent] = useState(false);
  const [digits, setDigits] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const email = profile?.email ?? session?.user.email ?? "";

  useEffect(() => {
    if (!enabled) router.replace("/home");
    else if (!loading && !session) router.replace("/sign-in");
    else if (!loading && verified) router.replace("/home");
  }, [enabled, loading, session, verified, router]);

  const send = async () => {
    setError(null);
    setBusy(true);
    const err = await sendCode(email);
    setBusy(false);
    if (err) return setError(err);
    setDigits(EMPTY);
    setSent(true);
  };

  const verify = async () => {
    setError(null);
    setBusy(true);
    const err = await verifyCode(email, digits.join(""));
    setBusy(false);
    if (err) return setError(err);
    router.replace("/home");
  };

  return (
    <AuthFrame>
      <div className="rounded-lg border border-mist bg-white p-6 sm:p-8">
        <span className="rounded bg-panel px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">One-time check</span>
        <h2 className="mt-4 flex items-center gap-2 font-serif text-[28px] leading-9"><MailCheck aria-hidden className="size-7 text-forest" />Verify your email</h2>
        <p className="mt-3 text-sm text-muted">
          Steward confirms every account’s email once with a code. We’ll send a 6-digit code to <span className="font-semibold text-charcoal">{email || "your email"}</span>.
        </p>
        {!sent ? (
          <div className="mt-6 space-y-4">
            <Button className="w-full" icon={Mail} disabled={busy || !email} onClick={send}>{busy ? "Sending…" : "Send the code"}</Button>
            {error && <ErrorNote>{error}</ErrorNote>}
          </div>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); verify(); }}>
            <fieldset>
              <legend className="flex w-full justify-between text-sm font-semibold">
                6-digit code
                <button type="button" onClick={send} disabled={busy} className="font-semibold text-forest underline">Send a new code</button>
              </legend>
              <CodeInput digits={digits} onChange={setDigits} disabled={busy} />
            </fieldset>
            <Button type="submit" className="w-full" icon={ArrowRight} disabled={busy || digits.join("").length < 6}>{busy ? "Checking…" : "Verify"}</Button>
            <p className="text-xs text-muted">The code expires in 10 minutes. Can’t find it? Check spam or promotions.</p>
            {error && <ErrorNote>{error}</ErrorNote>}
          </form>
        )}
        <button type="button" onClick={async () => { await signOut(); router.replace("/sign-in"); }} className="mt-6 text-sm font-semibold text-muted underline">Use a different account</button>
      </div>
    </AuthFrame>
  );
}
