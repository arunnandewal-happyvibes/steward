"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, Fingerprint, Lock, ShieldCheck, X } from "lucide-react";
import { people } from "@/lib/sample-data";
import { useProto } from "@/lib/store";
import { Button, Chip } from "./ui";

/**
 * A fresh identity check tied to one specific action (architecture.md 3.6).
 * The caller shows exactly what is being approved in `children`; `onConfirm` runs once the check passes.
 */
export function StepUpDialog({
  open,
  label,
  title,
  confirmLabel,
  doneTitle,
  doneBody,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  label: string;
  title: string;
  confirmLabel: string;
  doneTitle: string;
  doneBody: React.ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { role } = useProto();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    setDigits(Array(6).fill(""));
    setChecking(false);
    setDone(false);
    const t = setTimeout(() => inputs.current[0]?.focus(), 50);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!open) return null;

  const confirm = () => {
    onConfirm();
    setDone(true);
  };
  const useDevice = () => {
    setChecking(true);
    setTimeout(confirm, 900);
  };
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="stepup-dialog-title" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-mist bg-white p-5 sm:max-w-lg sm:rounded-lg sm:p-7">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-mist sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <Chip tone="info" icon={ShieldCheck}>{label}</Chip>
          <button type="button" aria-label="Close" onClick={onClose} className="-m-2 rounded-lg p-2 text-muted hover:bg-panel"><X className="size-5" /></button>
        </div>

        {done ? (
          <div className="py-6 text-center">
            <CircleCheck aria-hidden className="mx-auto size-12 text-forest" />
            <h2 className="mt-3 font-serif text-2xl">{doneTitle}</h2>
            <p className="mt-2 text-sm text-muted">{doneBody}</p>
            <p className="mt-4 text-xs text-muted">Recorded in the audit trail as {people[role].name}, {people[role].role}, with a step-up check.</p>
            <Button className="mt-6 w-full" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <>
            <h2 id="stepup-dialog-title" className="mt-4 font-serif text-[28px] leading-9">{title}</h2>
            <div className="mt-4">{children}</div>
            <fieldset className="mt-5">
              <legend className="text-sm">6-digit code sent to <span className="num font-semibold">+91 ••••• 12345</span></legend>
              <div className="mt-3 grid grid-cols-6 gap-2">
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
            <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-mist" />or<span className="h-px flex-1 bg-mist" /></div>
            <Button variant="secondary" className="w-full" icon={Fingerprint} onClick={useDevice} disabled={checking}>
              {checking ? "Checking this device…" : "Use device passkey or biometric"}
            </Button>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr]">
              <Button variant="secondary" className="order-2 sm:order-1" onClick={onClose}>Cancel</Button>
              <Button icon={Lock} className="order-1 sm:order-2" disabled={digits.join("").length < 6 || checking} onClick={confirm}>{confirmLabel}</Button>
            </div>
            <p className="mt-3 text-xs text-brass-text">Prototype: any 6 digits work, and the passkey button always succeeds.</p>
          </>
        )}
      </div>
    </div>
  );
}
