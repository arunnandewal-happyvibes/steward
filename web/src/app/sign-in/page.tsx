"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileCheck, Lock, ShieldCheck, Users } from "lucide-react";
import { Button, PrototypeNote } from "@/components/ui";
import { society } from "@/lib/sample-data";
import { asset } from "@/lib/site";
import Link from "next/link";

const PROMISES = [
  { icon: FileCheck, title: "Proof of every rupee saved", body: "Penalties avoided and errors caught, each backed by a filing, challan or invoice trail." },
  { icon: ShieldCheck, title: "One-tap approvals on trusted devices", body: "Routine bills in one tap. High-value payments and bank changes always ask again." },
  { icon: Users, title: "Continuity across committees", body: "Contracts, registers and open items hand over cleanly when office-bearers change." },
];

export default function SignInPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [id, setId] = useState("arun.menon@amberwood.example");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [trust, setTrust] = useState(true);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const code = digits.join("");

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split("");
      setDigits([...next, ...Array(6 - next.length).fill("")]);
      inputs.current[Math.min(5, next.length)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) inputs.current[i + 1]?.focus();
  };

  return (
    <main className="grid min-h-screen pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] lg:grid-cols-12 lg:p-0">
      <section className="hidden flex-col justify-between bg-forest p-12 text-white lg:col-span-5 lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <img src={asset("/logo-mark.svg")} alt="" className="size-11 rounded-xl ring-1 ring-white/20" />
            <div>
              <p className="font-serif text-2xl">Steward</p>
              <p className="text-[11px] uppercase tracking-[0.08em] text-white/70">Committee workspace</p>
            </div>
          </div>
          <h1 className="mt-14 max-w-md font-serif text-[40px] leading-[48px]">Your society, professionally stewarded.</h1>
          <ul className="mt-10 space-y-6">
            {PROMISES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10"><Icon aria-hidden className="size-5 text-brass" /></span>
                <div><p className="font-semibold">{title}</p><p className="mt-0.5 text-sm text-white/75">{body}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">{society.name} · {society.city} · Managing committee portal</p>
      </section>

      <section className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <img src={asset("/logo-full.svg")} alt="Steward" className="mx-auto h-32 w-auto" />
            <p className="mt-2 text-xs text-muted">{society.name} · {society.city} · Managing committee portal</p>
          </div>

          <div className="rounded-lg border border-mist bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="rounded bg-panel px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Step {step} of 2 · {step === 1 ? "Identify" : "Verify"}</span>
              <span className="text-xs font-semibold text-brass-text">Committee access</span>
            </div>
            <h2 className="mt-4 font-serif text-[28px] leading-9">Sign in to your committee workspace</h2>

            {step === 1 ? (
              <form
                className="mt-6 space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  setStep(2);
                  setTimeout(() => inputs.current[0]?.focus(), 50);
                }}
              >
                <label className="block">
                  <span className="text-sm font-semibold">Email or phone number</span>
                  <input value={id} onChange={(e) => setId(e.target.value)} required className="mt-2 h-11 w-full rounded-lg border border-mist bg-ivory px-3 focus:border-forest focus:outline-none" />
                </label>
                <Button type="submit" className="w-full" icon={ArrowRight}>Send code</Button>
              </form>
            ) : (
              <form
                className="mt-6 space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.length === 6) router.push("/home");
                }}
              >
                <p className="text-sm text-muted">
                  Enter the 6-digit code sent to <span className="font-semibold text-charcoal">{id}</span>.{" "}
                  <button type="button" className="font-semibold text-forest underline" onClick={() => setStep(1)}>Change</button>
                </p>
                <fieldset>
                  <legend className="flex w-full justify-between text-sm font-semibold">6-digit code <span className="font-normal text-brass-text">Resend in 0:19</span></legend>
                  <div className="mt-2 grid grid-cols-6 gap-2">
                    {digits.map((d, i) => (
                      <input
                        key={i}
                        ref={(el) => { inputs.current[i] = el; }}
                        value={d}
                        inputMode="numeric"
                        autoComplete={i === 0 ? "one-time-code" : "off"}
                        aria-label={`Digit ${i + 1}`}
                        maxLength={6}
                        onChange={(e) => setDigit(i, e.target.value)}
                        onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && inputs.current[i - 1]?.focus()}
                        className="num h-14 w-full rounded-lg border border-mist bg-ivory text-center font-serif text-2xl focus:border-forest focus:outline-none"
                      />
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" checked={trust} onChange={(e) => setTrust(e.target.checked)} className="mt-0.5 size-[18px] accent-forest" />
                  <span>Trust this device for 30 days <span className="block text-xs text-muted">Enables one-tap approvals for routine bills. High-value items still ask again.</span></span>
                </label>
                <Button type="submit" className="w-full" icon={ArrowRight} disabled={code.length < 6}>Verify and sign in</Button>
              </form>
            )}
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted"><Lock aria-hidden className="size-3.5" /> Multi-factor sign-in</p>
          <p className="mt-1 text-center text-xs text-muted">High-value payments always require a fresh step-up check.</p>
          <div className="mt-6"><PrototypeNote>early access with a fictional society’s sample data. Any 6 digits work; no code is sent. Please don’t enter real details.</PrototypeNote></div>
          <p className="mt-3 text-center text-xs"><Link href="/policy" className="font-semibold text-forest underline">Terms and privacy</Link> <span className="text-muted">· registrations in progress</span></p>
        </div>
      </section>
    </main>
  );
}
