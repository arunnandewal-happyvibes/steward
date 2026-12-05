"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { ApprovalAction, approverStatus, StepUpModal } from "@/components/approvals";
import { Card, Chip, Money, PageTitle, PrototypeNote } from "@/components/ui";
import { formatDate, formatINR } from "@/lib/format";
import { STEP_UP_LIMIT } from "@/lib/sample-data";
import { useApprovals, type ApprovalView } from "@/lib/store";

export default function ApprovalsPage() {
  const { all, waitingOnMe } = useApprovals();
  const [stepUp, setStepUp] = useState<ApprovalView | null>(null);
  const sorted = [...all].sort((a, b) => Number(a.complete) - Number(b.complete) || a.due.localeCompare(b.due));

  return (
    <>
      <PageTitle title="Approvals" sub={`${waitingOnMe.length} waiting for you · bills above ${formatINR(STEP_UP_LIMIT)} need a step-up check and a second office-bearer`} />
      <div className="mb-4"><PrototypeNote>a simple list until the approvals inbox (group D) is designed. Approve here or switch roles from the menu at top right.</PrototypeNote></div>
      <Card>
        <ul className="divide-y divide-mist">
          {sorted.map((a) => (
            <li key={a.id} className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{a.vendor}</p>
                  {a.stepUp && <Chip tone="draft" icon={Lock}>Step-up</Chip>}
                </div>
                <p className="text-[13px] text-muted">{a.item} · {a.detail} · {a.check}</p>
                <p className="num text-xs text-muted">Due {formatDate(a.due)} · {a.invoice} · {approverStatus(a)}</p>
              </div>
              <Money value={a.amount} className="font-serif text-xl sm:text-right" />
              <div className="sm:text-right"><ApprovalAction a={a} onStepUp={setStepUp} /></div>
            </li>
          ))}
        </ul>
      </Card>
      <StepUpModal approval={stepUp} onClose={() => setStepUp(null)} />
    </>
  );
}
