"use client";

import { useRef } from "react";
import Link from "next/link";
import { FileCheck, ShieldCheck, Users } from "lucide-react";
import { society } from "@/lib/sample-data";
import { asset } from "@/lib/site";

const PROMISES = [
  { icon: FileCheck, title: "Proof of every rupee saved", body: "Penalties avoided and errors caught, each backed by a filing, challan or invoice trail." },
  { icon: ShieldCheck, title: "One-tap approvals on trusted devices", body: "Routine bills in one tap. High-value payments and bank changes always ask again." },
  { icon: Users, title: "Continuity across committees", body: "Contracts, registers and open items hand over cleanly when office-bearers change." },
];

/** The two-column frame shared by sign-in, verification and the sign-in callback. */
export function AuthFrame({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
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
          {children}
          {footer}
          <p className="mt-3 text-center text-xs"><Link href="/policy" className="font-semibold text-forest underline">Terms and privacy</Link> <span className="text-muted">· registrations in progress</span></p>
        </div>
      </section>
    </main>
  );
}

/** Six boxes for a one-time code. Pasting a whole code fills every box. */
export function CodeInput({ digits, onChange, disabled }: { digits: string[]; onChange: (d: string[]) => void; disabled?: boolean }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split("");
      onChange([...next, ...Array(6 - next.length).fill("")]);
      inputs.current[Math.min(5, next.length)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    onChange(next);
    if (clean && i < 5) inputs.current[i + 1]?.focus();
  };
  return (
    <div className="mt-2 grid grid-cols-6 gap-2">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          maxLength={6}
          autoFocus={i === 0}
          onChange={(e) => set(i, e.target.value)}
          onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && inputs.current[i - 1]?.focus()}
          className="num h-14 w-full rounded-lg border border-mist bg-ivory text-center font-serif text-2xl focus:border-forest focus:outline-none disabled:opacity-60"
        />
      ))}
    </div>
  );
}

/** Google's "G" mark, drawn inline so nothing loads from another site. */
export function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-md border border-brick/40 bg-white px-3 py-2 text-sm text-brick">{children}</p>;
}
