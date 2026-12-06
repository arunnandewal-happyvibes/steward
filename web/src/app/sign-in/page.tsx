"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { AuthFrame, CodeInput, ErrorNote, GoogleMark } from "@/components/auth-ui";
import { Button, PrototypeNote } from "@/components/ui";
import { useAuth } from "@/lib/auth";

const EMPTY = Array<string>(6).fill("");

export default function SignInPage() {
  const { enabled } = useAuth();
  return enabled ? <AccountSignIn /> : <SampleSignIn />;
}

/** Real sign-in: Google, or a 6-digit code emailed to the user. Entering the code also verifies the email. */
function AccountSignIn() {
  const router = useRouter();
  const { loading, session, verified, sendCode, verifyCode, signInWithGoogle, noteTermsAgreed } = useAuth();
  const [step, setStep] = useState<"start" | "code">("start");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [digits, setDigits] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const code = digits.join("");

  // Already signed in: go straight on.
  useEffect(() => {
    if (!loading && session) router.replace(verified ? "/home" : "/verify");
  }, [loading, session, verified, router]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const send = async () => {
    setError(null);
    if (!agreed) return setError("Please agree to the Terms and privacy notice first.");
    setBusy(true);
    noteTermsAgreed();
    const err = await sendCode(email);
    setBusy(false);
    if (err) return setError(err);
    setDigits(EMPTY);
    setStep("code");
    setResendIn(60);
  };

  const verify = async () => {
    setError(null);
    setBusy(true);
    const err = await verifyCode(email, code);
    setBusy(false);
    if (err) return setError(err);
    router.replace("/home");
  };

  const google = async () => {
    setError(null);
    if (!agreed) return setError("Please agree to the Terms and privacy notice first.");
    noteTermsAgreed();
    setBusy(true);
    const err = await signInWithGoogle();
    if (err) {
      setBusy(false);
      setError(err);
    }
  };

  return (
    <AuthFrame
      footer={
        <>
          <p className="mt-6 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted"><Lock aria-hidden className="size-3.5" /> Verified sign-in</p>
          <p className="mt-1 text-center text-xs text-muted">Every account confirms its email with a one-time code.</p>
          <div className="mt-6"><PrototypeNote>early access. Your account is real; the society inside is a fictional sample.</PrototypeNote></div>
        </>
      }
    >
      <div className="rounded-lg border border-mist bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="rounded bg-panel px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{step === "start" ? "Step 1 of 2 · Sign in" : "Step 2 of 2 · Verify"}</span>
          <span className="text-xs font-semibold text-brass-text">Early access</span>
        </div>
        <h2 className="mt-4 font-serif text-[28px] leading-9">{step === "start" ? "Sign in or create your account" : "Check your email"}</h2>

        {step === "start" ? (
          <div className="mt-6 space-y-5">
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-[18px] shrink-0 accent-forest" />
              <span>I have read and agree to the <Link href="/policy" className="font-semibold text-forest underline">Terms and privacy</Link> notice, including what Steward records when I sign in and use it.</span>
            </label>
            <button type="button" onClick={google} disabled={busy} className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-mist bg-white text-sm font-semibold hover:bg-panel disabled:opacity-60">
              <GoogleMark /> Continue with Google
            </button>
            <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-mist" />or use your email<span className="h-px flex-1 bg-mist" /></div>
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label className="block">
                <span className="text-sm font-semibold">Email address</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="you@gmail.com" className="mt-2 h-11 w-full rounded-lg border border-mist bg-ivory px-3 focus:border-forest focus:outline-none" />
              </label>
              <Button type="submit" className="w-full" icon={Mail} disabled={busy || !email}>{busy ? "Sending…" : "Email me a code"}</Button>
            </form>
            {error && <ErrorNote>{error}</ErrorNote>}
          </div>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); verify(); }}>
            <p className="text-sm text-muted">
              Enter the 6-digit code sent to <span className="font-semibold text-charcoal">{email}</span>. It expires in 10 minutes.{" "}
              <button type="button" className="font-semibold text-forest underline" onClick={() => { setStep("start"); setError(null); }}>Change</button>
            </p>
            <fieldset>
              <legend className="flex w-full justify-between text-sm font-semibold">
                6-digit code
                {resendIn > 0 ? (
                  <span className="num font-normal text-muted">Resend in 0:{String(resendIn).padStart(2, "0")}</span>
                ) : (
                  <button type="button" onClick={send} className="font-semibold text-forest underline">Send a new code</button>
                )}
              </legend>
              <CodeInput digits={digits} onChange={setDigits} disabled={busy} />
            </fieldset>
            <Button type="submit" className="w-full" icon={ArrowRight} disabled={busy || code.length < 6}>{busy ? "Checking…" : "Verify and continue"}</Button>
            <p className="text-xs text-muted">Can’t find it? Check spam or promotions. Steward never asks for this code by phone or chat.</p>
            {error && <ErrorNote>{error}</ErrorNote>}
          </form>
        )}
      </div>
    </AuthFrame>
  );
}

/** Sample sign-in, used when accounts aren't configured (local development without Supabase). */
function SampleSignIn() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [id, setId] = useState("arun.menon@amberwood.example");
  const [digits, setDigits] = useState(EMPTY);
  const [trust, setTrust] = useState(true);
  const code = digits.join("");

  return (
    <AuthFrame
      footer={
        <>
          <p className="mt-6 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted"><Lock aria-hidden className="size-3.5" /> Multi-factor sign-in</p>
          <p className="mt-1 text-center text-xs text-muted">High-value payments always require a fresh step-up check.</p>
          <div className="mt-6"><PrototypeNote>early access with a fictional society’s sample data. Any 6 digits work; no code is sent. Please don’t enter real details.</PrototypeNote></div>
        </>
      }
    >
      <div className="rounded-lg border border-mist bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="rounded bg-panel px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Step {step} of 2 · {step === 1 ? "Identify" : "Verify"}</span>
          <span className="text-xs font-semibold text-brass-text">Committee access</span>
        </div>
        <h2 className="mt-4 font-serif text-[28px] leading-9">Sign in to your committee workspace</h2>

        {step === 1 ? (
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); setStep(2); }}>
            <label className="block">
              <span className="text-sm font-semibold">Email or phone number</span>
              <input value={id} onChange={(e) => setId(e.target.value)} required className="mt-2 h-11 w-full rounded-lg border border-mist bg-ivory px-3 focus:border-forest focus:outline-none" />
            </label>
            <Button type="submit" className="w-full" icon={ArrowRight}>Send code</Button>
          </form>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) router.push("/home"); }}>
            <p className="text-sm text-muted">
              Enter the 6-digit code sent to <span className="font-semibold text-charcoal">{id}</span>.{" "}
              <button type="button" className="font-semibold text-forest underline" onClick={() => setStep(1)}>Change</button>
            </p>
            <fieldset>
              <legend className="flex w-full justify-between text-sm font-semibold">6-digit code <span className="font-normal text-brass-text">Resend in 0:19</span></legend>
              <CodeInput digits={digits} onChange={setDigits} />
            </fieldset>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={trust} onChange={(e) => setTrust(e.target.checked)} className="mt-0.5 size-[18px] accent-forest" />
              <span>Trust this device for 30 days <span className="block text-xs text-muted">Enables one-tap approvals for routine bills. High-value items still ask again.</span></span>
            </label>
            <Button type="submit" className="w-full" icon={ArrowRight} disabled={code.length < 6}>Verify and sign in</Button>
          </form>
        )}
      </div>
    </AuthFrame>
  );
}
