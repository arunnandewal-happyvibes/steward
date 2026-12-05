"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, CirclePause, Lock, MessageSquare, Plus } from "lucide-react";
import { ApprovalAction, approverStatus, StepUpModal } from "@/components/approvals";
import { Button, Card, Chip, LinkButton, Money, PageTitle, cx } from "@/components/ui";
import { formatDate, formatINR, sumPaise } from "@/lib/format";
import { STEP_UP_LIMIT } from "@/lib/sample-data";
import { useApprovals, useProto, type ApprovalView } from "@/lib/store";

type Tab = "mine" | "others" | "done";

export default function ApprovalsPage() {
  const { all, waitingOnMe } = useApprovals();
  const { approve } = useProto();
  const [tab, setTab] = useState<Tab>("mine");
  const [stepUp, setStepUp] = useState<ApprovalView | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkDone, setBulkDone] = useState<string | null>(null);

  const byDue = (a: ApprovalView, b: ApprovalView) => a.due.localeCompare(b.due);
  const lists = useMemo(
    () => ({
      mine: [...waitingOnMe].sort(byDue),
      others: all.filter((a) => !a.complete && (a.approvedByMe || a.requestedByMe)).sort(byDue),
      done: all.filter((a) => a.complete).sort(byDue),
    }),
    [all, waitingOnMe],
  );
  const rows = lists[tab];
  const routine = lists.mine.filter((a) => !a.stepUp);
  const selected = routine.filter((a) => picked.has(a.id));

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const bulkApprove = () => {
    selected.forEach((a) => approve(a.id, "one-tap"));
    setBulkDone(`${selected.length} routine ${selected.length === 1 ? "bill" : "bills"} approved, ${formatINR(sumPaise(selected.map((a) => a.amount)))} in all. Each one is recorded in the audit trail.`);
    setPicked(new Set());
  };

  const TABS: { id: Tab; label: string; short: string }[] = [
    { id: "mine", label: "Waiting for you", short: "For you" },
    { id: "others", label: "Waiting for others", short: "Others" },
    { id: "done", label: "Approved", short: "Approved" },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Approvals · workflow 3"
        title="Approvals"
        sub={`${waitingOnMe.length} waiting for you · bills above ${formatINR(STEP_UP_LIMIT)} need a step-up check and a second office-bearer`}
        action={<LinkButton href="/approvals/new" icon={Plus}>Capture a bill</LinkButton>}
      />

      <div role="tablist" aria-label="Approvals" className="-mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-mist px-4 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => { setTab(t.id); setBulkDone(null); }}
            className={cx("-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-semibold sm:px-3", tab === t.id ? "border-forest text-forest" : "border-transparent text-muted hover:text-charcoal")}
          >
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
            <span className="num rounded-full bg-panel px-1.5 text-[11px]">{lists[t.id].length}</span>
          </button>
        ))}
      </div>

      {bulkDone && (
        <p role="status" className="mb-4 flex items-start gap-2 rounded-lg border border-forest-tint bg-forest-tint px-4 py-3 text-sm text-forest-deep">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0" /> {bulkDone}
        </p>
      )}

      {tab === "mine" && routine.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-mist bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-forest"
              checked={selected.length === routine.length}
              onChange={(e) => setPicked(e.target.checked ? new Set(routine.map((a) => a.id)) : new Set())}
            />
            <span>
              Select all routine bills <span className="num text-muted">({routine.length}, up to {formatINR(STEP_UP_LIMIT)} each)</span>
            </span>
          </label>
          <Button icon={Check} disabled={!selected.length} onClick={bulkApprove}>
            {selected.length ? <>Approve {selected.length} · <Money value={sumPaise(selected.map((a) => a.amount))} /></> : "Approve selected"}
          </Button>
        </div>
      )}

      <Card>
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted sm:px-6">
            {tab === "mine" ? "Nothing is waiting for you. Bills you have approved are under Waiting for others or Approved." : tab === "others" ? "Nothing is waiting on another office-bearer." : "No bills approved yet in this cycle."}
          </p>
        ) : (
          <ul className="divide-y divide-mist">
            {rows.map((a) => {
              const canPick = tab === "mine" && !a.stepUp;
              return (
                <li key={a.id} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-3 px-4 py-4 sm:px-6 md:grid-cols-[auto_1fr_auto_auto] md:items-center md:gap-x-5">
                  <div className="row-span-2 pt-0.5 md:row-span-1 md:pt-0">
                    {canPick ? (
                      <input type="checkbox" aria-label={`Select ${a.vendor} ${formatINR(a.amount)}`} className="size-5 accent-forest" checked={picked.has(a.id)} onChange={() => toggle(a.id)} />
                    ) : (
                      <span className="flex size-5 items-center justify-center text-muted" title={a.stepUp ? "Needs a step-up check: open to verify" : undefined}>
                        {a.stepUp && !a.complete ? <Lock aria-hidden className="size-4" /> : a.complete ? <Check aria-hidden className="size-4 text-forest" /> : null}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link href={`/approvals/${a.id}`} className="font-semibold hover:text-forest hover:underline">{a.vendor}</Link>
                      {a.stepUp && <Chip tone="draft" icon={Lock}>Step-up</Chip>}
                      {a.held && <Chip tone="pending" icon={CirclePause}>Payment held</Chip>}
                      {a.queries.length > 0 && <Chip tone="info" icon={MessageSquare}>Query sent</Chip>}
                    </div>
                    <p className="text-[13px] text-muted">{a.item} · {a.detail}</p>
                    <p className="num text-xs text-muted">Due {formatDate(a.due)} · {a.invoice} · {approverStatus(a)}</p>
                  </div>
                  <div className="col-start-2 flex items-center justify-between gap-3 md:col-start-auto md:contents">
                    <Money value={a.amount} className="font-serif text-xl md:text-right" />
                    <div className="flex items-center gap-2 md:justify-end">
                      <ApprovalAction a={a} onStepUp={setStepUp} compact />
                      <Link href={`/approvals/${a.id}`} aria-label={`Open ${a.vendor} bill`} className="rounded-lg p-2 text-muted hover:bg-panel hover:text-charcoal">
                        <ChevronRight aria-hidden className="size-4" />
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="mt-4 text-xs text-muted">
        Routine bills up to {formatINR(STEP_UP_LIMIT)} can be approved in one tap, singly or together. Bills above it can’t be bulk-approved: open each one, check what you’re approving, and confirm with a step-up check. The {formatINR(STEP_UP_LIMIT)} limit is a placeholder until the committee sets it.
      </p>

      <StepUpModal approval={stepUp} onClose={() => setStepUp(null)} />
    </>
  );
}
