"use client";

import { CircleAlert, CircleCheck, Info, OctagonX } from "lucide-react";
import { billChecks, type BillCheck, type CheckLevel } from "@/lib/bills";
import { approvalSeeds } from "@/lib/sample-data";
import { useProto, useVendorState, type ApprovalView } from "@/lib/store";
import { vendorById } from "@/lib/vendors";
import { cx } from "./ui";

const LEVEL: Record<CheckLevel, { icon: typeof Info; tone: string; word: string }> = {
  ok: { icon: CircleCheck, tone: "text-forest", word: "Passed" },
  info: { icon: Info, tone: "text-muted", word: "Note" },
  warn: { icon: CircleAlert, tone: "text-brass-text", word: "Check" },
  block: { icon: OctagonX, tone: "text-brick", word: "Stopped" },
};

/** Each check carries an icon and a word, so the result never depends on colour alone. */
export function CheckList({ checks, className }: { checks: BillCheck[]; className?: string }) {
  return (
    <ul className={cx("divide-y divide-mist", className)}>
      {checks.map((c) => {
        const L = LEVEL[c.level];
        return (
          <li key={c.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <L.icon aria-hidden className={cx("mt-0.5 size-[18px] shrink-0", L.tone)} />
            <div className="min-w-0">
              <p className={cx("text-sm font-semibold", c.level === "block" ? "text-brick" : "text-charcoal")}>
                <span className="sr-only">{L.word}: </span>
                {c.label}
              </p>
              {c.detail && <p className="text-[13px] text-muted">{c.detail}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Checks for a bill already in approvals. */
export function useBillChecks(a: ApprovalView | undefined): BillCheck[] {
  const { capturedBills } = useProto();
  const vs = useVendorState();
  if (!a) return [];
  const v = vendorById(a.vendorId);
  if (!v) return [];
  return billChecks(a, v, {
    bills: [...capturedBills, ...approvalSeeds],
    vendorApproved: vs.vendorApproved(v.id),
    bankChangePending: vs.bankChangePending(v.id),
    stewardCheck: a.requestedRole ? undefined : a.check,
  });
}
