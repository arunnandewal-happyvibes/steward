"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, CircleCheck, Fingerprint, Lock, ShieldCheck, X } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import { people, STEP_UP_LIMIT } from "@/lib/sample-data";
import { useApprovals, useProto, type ApprovalView } from "@/lib/store";
import { Button, Chip, Money, cx } from "./ui";

const roleName = (r: string) => people[r as keyof typeof people]?.role ?? r;

/** Who still has to approve, in plain words. */
export function approverStatus(a: ApprovalView): string {
  if (a.complete) return `Approved by ${a.records.map((r) => roleName(r.role)).join(" and ")}`;
  if (a.records.length) return `${a.records.map((r) => roleName(r.role)).join(", ")} approved · needs 1 more office-bearer`;
  return a.required === 2 ? "Needs 2 office-bearers" : "Needs 1 office-bearer";
}

/** The right control for an approval from the current viewer's seat. */
export function ApprovalAction({ a, onStepUp, compact }: { a: ApprovalView; onStepUp: (a: ApprovalView) => void; compact?: boolean }) {
  const { approve } = useProto();
  if (a.complete) return <Chip tone="approved">{a.held ? "Approved · payment held" : "Approved"}</Chip>;
  if (a.approvedByMe) return <Chip tone="pending">You approved · awaiting 2nd</Chip>;
  if (a.requestedByMe) return <Chip tone="draft">Captured by you</Chip>;
  if (a.stepUp)
    return (
      <Button variant="secondary" size="sm" icon={Lock} onClick={() => onStepUp(a)}>
        {compact ? "Review" : "Review and verify"}
      </Button>
    );
  return (
    <Button size="sm" icon={Check} onClick={() => approve(a.id, "one-tap")} aria-label={`Approve ${a.vendor} ${formatINR(a.amount)}`}>
      {compact ? "Approve" : "Approve (1 tap)"}
    </Button>
  );
}

/** Approvals shown on a home: still pending, plus anything approved during this visit so the result stays visible. */
export function useHomeApprovals(limit: number) {
  const { all } = useApprovals();
  const rows = all
    .filter((a) => !a.complete || a.records.some((r) => r.at !== "earlier"))
    .sort((x, y) => Number(x.complete) - Number(y.complete) || x.due.localeCompare(y.due));
  return { rows: rows.slice(0, limit), total: all.filter((a) => !a.complete).length };
}

export function StepUpModal({ approval, onClose }: { approval: ApprovalView | null; onClose: () => void }) {
  const { approve, role } = useProto();
  const { all } = useApprovals();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [checkingDevice, setCheckingDevice] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const dialog = useRef<HTMLDivElement>(null);

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const openId = approval?.id ?? null;

  // Reset only when a different approval is opened, not on every parent re-render.
  useEffect(() => {
    if (!openId) return;
    setDigits(Array(6).fill(""));
    setDoneId(null);
    setCheckingDevice(false);
    const t = setTimeout(() => inputs.current[0]?.focus(), 50);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", esc);
    };
  }, [openId]);

  if (!approval) return null;
  const live = all.find((a) => a.id === approval.id) ?? approval;
  const code = digits.join("");

  const confirm = () => {
    approve(approval.id, "step-up");
    setDoneId(approval.id);
  };
  const useDevice = () => {
    setCheckingDevice(true);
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
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="stepup-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-mist bg-white p-5 sm:max-w-lg sm:rounded-lg sm:p-7"
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-mist sm:hidden" />
        <div className="flex items-start justify-between gap-3">
          <Chip tone="info" icon={ShieldCheck}>High-value approval</Chip>
          <button type="button" aria-label="Close" onClick={onClose} className="-m-2 rounded-lg p-2 text-muted hover:bg-panel">
            <X className="size-5" />
          </button>
        </div>

        {doneId ? (
          <div className="py-6 text-center">
            <CircleCheck aria-hidden className="mx-auto size-12 text-forest" />
            <h2 className="mt-3 font-serif text-2xl">{live.complete ? "Approved" : "Your approval is recorded"}</h2>
            <p className="mt-2 text-sm text-muted">
              {live.vendor} · <Money value={live.amount} />
              <br />
              {live.complete
                ? live.held
                  ? "Both office-bearers have approved. Payment is held until the vendor's new bank details are approved."
                  : "Both office-bearers have approved. The bill moves to payment."
                : "A second office-bearer must approve before payment. They have been notified."}
            </p>
            <p className="mt-4 text-xs text-muted">Recorded in the audit trail as {people[role].name}, {people[role].role}, with a step-up check.</p>
            <Button className="mt-6 w-full" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <>
            <h2 id="stepup-title" className="mt-4 font-serif text-[28px] leading-9">Step-up verification required</h2>
            <p className="mt-2 text-sm text-muted">
              This bill is above the one-tap limit of <Money value={STEP_UP_LIMIT} />. Confirm it is you to approve it.
            </p>

            <div className="mt-5 rounded-lg bg-panel p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Amount</p>
                <Chip tone="pending" className="whitespace-normal!">{approverStatus(live)}</Chip>
              </div>
              <p className="num mt-1 font-serif text-[40px] leading-[48px]">{formatINR(live.amount)}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div><dt className="text-xs text-muted">Item</dt><dd>{live.item}</dd></div>
                <div><dt className="text-xs text-muted">Vendor</dt><dd>{live.vendor}</dd></div>
                <div><dt className="text-xs text-muted">Budget head</dt><dd>{live.budgetHead}</dd></div>
                <div><dt className="text-xs text-muted">Checked by</dt><dd className="flex items-center gap-1">{live.reviewedBy}</dd></div>
                <div><dt className="text-xs text-muted">Invoice</dt><dd className="num">{live.invoice} · due {formatDate(live.due)}</dd></div>
                <div><dt className="text-xs text-muted">Check</dt><dd className="flex items-center gap-1"><Check aria-hidden className="size-3.5 text-forest" />{live.check}</dd></div>
              </dl>
            </div>

            <fieldset className="mt-5">
              <legend className="flex w-full items-center justify-between text-sm">
                <span>6-digit code sent to <span className="num font-semibold">+91 ••••• 12345</span></span>
                <button type="button" className="text-[13px] font-semibold text-brass-text">Resend</button>
              </legend>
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
            <Button variant="secondary" className="w-full" icon={Fingerprint} onClick={useDevice} disabled={checkingDevice}>
              {checkingDevice ? "Checking this device…" : "Use device passkey or biometric"}
            </Button>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_2fr]">
              <Button variant="secondary" className="order-2 sm:order-1" onClick={onClose}>Cancel</Button>
              <Button icon={Lock} className="order-1 sm:order-2" disabled={code.length < 6 || checkingDevice} onClick={confirm}>
                Confirm and approve <Money value={live.amount} />
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted">Society policy: a second approver is needed above <Money value={STEP_UP_LIMIT} />. This approval is recorded in the audit trail.</p>
            <p className="mt-2 text-xs text-brass-text">Prototype: any 6 digits work, and the passkey button always succeeds.</p>
          </>
        )}
      </div>
    </div>
  );
}

/** Approvals card used on the Treasurer home: table on desktop, cards on mobile. */
export function PendingApprovalsCard({ limit = 3 }: { limit?: number }) {
  const { rows, total } = useHomeApprovals(limit);
  const [stepUp, setStepUp] = useState<ApprovalView | null>(null);

  return (
    <>
      <section className="overflow-hidden rounded-lg border border-mist bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-mist px-5 py-4 sm:px-6">
          <h2 className="font-serif text-xl font-medium">
            Pending approvals <span className="num font-sans text-[13px] text-muted">· showing {rows.length} of {total}</span>
          </h2>
          <Link href="/approvals" className="text-[13px] font-semibold text-forest hover:text-forest-deep">View all →</Link>
        </div>

        {/* Desktop table */}
        <table className="hidden w-full text-left md:table">
          <thead>
            <tr className="border-b border-mist bg-panel text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
              <th scope="col" className="px-5 py-3 sm:px-6">Vendor</th>
              <th scope="col" className="px-4 py-3">Due</th>
              <th scope="col" className="px-4 py-3 text-right">Amount</th>
              <th scope="col" className="px-5 py-3 text-right sm:px-6">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-b border-mist last:border-0">
                <td className="px-5 py-3 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{a.vendor}</span>
                    {a.stepUp && (
                      <span className="inline-flex items-center gap-1 rounded bg-panel px-1.5 py-0.5 text-[11px] font-semibold text-muted">
                        <Lock aria-hidden className="size-3" /> Step-up
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">{a.item} · {approverStatus(a)}</p>
                </td>
                <td className="num px-4 py-3 text-sm">{formatDate(a.due)}</td>
                <td className="px-4 py-3 text-right font-medium"><Money value={a.amount} /></td>
                <td className="px-5 py-3 text-right sm:px-6"><ApprovalAction a={a} onStepUp={setStepUp} compact /></td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile cards */}
        <ul className="divide-y divide-mist md:hidden">
          {rows.map((a) => (
            <li key={a.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{a.vendor}</p>
                  <p className="text-[13px] text-muted">{a.item} · {a.detail}</p>
                </div>
                <div className="text-right">
                  <Money value={a.amount} className="font-serif text-xl" />
                  <p className="num text-xs text-muted">Due {formatDate(a.due)}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Chip tone="info" icon={Check}>{a.check}</Chip>
                {a.stepUp && <Chip tone="pending" icon={Lock}>Above {formatINR(STEP_UP_LIMIT)}: step-up</Chip>}
              </div>
              <div className={cx("mt-3 flex items-center justify-between gap-3")}>
                <p className="text-xs text-muted">{approverStatus(a)}</p>
                <ApprovalAction a={a} onStepUp={setStepUp} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <StepUpModal approval={stepUp} onClose={() => setStepUp(null)} />
    </>
  );
}
