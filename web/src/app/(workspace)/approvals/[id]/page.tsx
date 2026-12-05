"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, ChevronRight, CircleDot, CirclePause, FileText, Lock, MessageSquare, Send } from "lucide-react";
import { ApprovalAction, approverStatus, StepUpModal } from "@/components/approvals";
import { CheckList, useBillChecks } from "@/components/bill-checks";
import { Button, Card, CardHeader, Chip, LinkButton, Money, PageTitle, cx } from "@/components/ui";
import { formatDate, formatINR, paise } from "@/lib/format";
import { people } from "@/lib/sample-data";
import { useApprovals, useProto, useVendorState, type ApprovalView } from "@/lib/store";
import { gstWithin, paidThisYear, proposedTds, tdsLabel, vendorById } from "@/lib/vendors";

export default function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { all } = useApprovals();
  const { raiseQuery } = useProto();
  const vs = useVendorState();
  const a = all.find((x) => x.id === id);
  const checks = useBillChecks(a);
  const [stepUp, setStepUp] = useState<ApprovalView | null>(null);
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);

  if (!a) {
    return (
      <>
        <PageTitle eyebrow="Approvals" title="Bill not found" />
        <Card className="p-6">
          <p className="text-muted">This bill isn’t in the prototype. Bills you capture are kept in this browser only.</p>
          <LinkButton href="/approvals" variant="secondary" className="mt-4">Back to approvals</LinkButton>
        </Card>
      </>
    );
  }
  const v = vendorById(a.vendorId)!;
  const gst = gstWithin(a.amount, v.gstRate);
  const tds = proposedTds(v, a.amount);
  const net = paise(a.amount - tds);
  const change = vs.bankChange(v.id);
  const changeApproved = vs.bankChangeApproval(v.id);
  const payTo = changeApproved && change ? change.to : v.bank;

  const trail: { when: string; text: React.ReactNode; tone?: "done" | "query" }[] = [
    { when: formatDate(a.invoiceDate), text: <>Invoice {a.invoice} dated by {a.vendor}</> },
    { when: formatDate(a.capturedOn), text: <>Captured by {a.requestedBy}</> },
    ...(a.requestedRole ? [] : [{ when: formatDate(a.capturedOn), text: <>Checked against the contract and tax details by {a.reviewedBy}: {a.check.toLowerCase()}</>, tone: "done" as const }]),
    ...a.records.map((r) => ({
      when: r.at === "earlier" ? "Before today" : r.at,
      text: <>{people[r.role].name} ({people[r.role].role}) approved{r.method === "step-up" ? " with a step-up check" : " in one tap"}</>,
      tone: "done" as const,
    })),
    ...a.queries.map((q) => ({ when: q.at, text: <>{q.who} asked: “{q.text}”</>, tone: "query" as const })),
  ];

  const send = () => {
    raiseQuery(a.id, query);
    setQuery("");
    setAsking(false);
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        <Link href="/approvals" className="hover:text-forest">Approvals</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span className="truncate text-charcoal">{a.invoice}</span>
      </nav>
      <PageTitle title={a.vendor} sub={<span className="num">{a.item} · {a.invoice} · due {formatDate(a.due)}</span>} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader eyebrow="Exactly what you are approving" title="Bill details" icon={FileText} />
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Invoice amount</p>
                  <Money value={a.amount} className="font-serif text-[40px] leading-[48px]" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {a.complete ? <Chip tone="approved">Approved</Chip> : <Chip tone="pending" className="whitespace-normal!">{approverStatus(a)}</Chip>}
                  {a.stepUp && <Chip tone="draft" icon={Lock}>Step-up</Chip>}
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                <Field label="Item">{a.item}<span className="block text-[13px] text-muted">{a.detail}</span></Field>
                <Field label="Budget head">{a.budgetHead}</Field>
                <Field label="Invoice"><span className="num">{a.invoice}, dated {formatDate(a.invoiceDate)}</span></Field>
                <Field label="Payment due"><span className="num">{formatDate(a.due)}</span></Field>
                <Field label="Pay to">
                  <span className="num">{payTo.name} ••{payTo.last4}</span>
                  <span className="block text-[13px] text-muted">IFSC {payTo.ifsc}</span>
                </Field>
                <Field label="Captured"><span className="num">{formatDate(a.capturedOn)}</span><span className="block text-[13px] text-muted">{a.requestedBy}</span></Field>
              </dl>
              {a.varianceReason && (
                <p className="mt-4 rounded-lg border border-brass bg-brass-tint/50 px-3 py-2 text-[13px] text-brass-text">
                  <span className="font-semibold">Reason for the difference from the contract:</span> {a.varianceReason}
                </p>
              )}
              {a.held && (
                <p className="mt-4 flex items-start gap-2 rounded-lg border border-brass bg-white px-3 py-2 text-[13px] text-brass-text">
                  <CirclePause aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Payment is held: {v.name} asked to change its bank account on {change && formatDate(change.requested)}. You can still approve the bill.{" "}
                    <Link href={`/vendors/${v.id}`} className="font-semibold underline">Review the bank change</Link>
                  </span>
                </p>
              )}
            </div>

            <div className="border-t border-mist bg-panel/60 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">Payment split</p>
                <Chip tone="draft">Draft · CA to confirm</Chip>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <Row label={v.gstRate ? `Includes GST at ${v.gstRate}%` : "GST"} value={v.gstRate ? formatINR(gst) : "None: vendor not registered"} muted />
                <Row label={`TDS proposed: ${tdsLabel(v)}`} value={tds ? `− ${formatINR(tds)}` : formatINR(tds)} muted />
                <Row label="Paid to the vendor" value={formatINR(net)} strong />
              </dl>
              <p className="mt-2 text-xs text-muted">TDS is worked out on the value before GST and rounded to the rupee. It is deposited with the government separately. The section and rate are drafts until CA Suresh Rao confirms them for this vendor.</p>
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Run on capture and again now" title="Checks" />
            <div className="p-5 sm:p-6"><CheckList checks={checks} /></div>
          </Card>

          <Card>
            <CardHeader eyebrow="Recorded in the audit trail" title="Trail" />
            <ol className="p-5 sm:p-6">
              {trail.map((t, i) => (
                <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < trail.length - 1 && <span aria-hidden className="absolute left-[7px] top-5 bottom-0 w-px bg-mist" />}
                  {t.tone === "done" ? <Check aria-hidden className="relative mt-0.5 size-[15px] shrink-0 rounded-full bg-forest p-0.5 text-white" />
                    : t.tone === "query" ? <MessageSquare aria-hidden className="relative mt-0.5 size-[15px] shrink-0 text-forest" />
                    : <CircleDot aria-hidden className="relative mt-0.5 size-[15px] shrink-0 text-muted" />}
                  <div className="min-w-0">
                    <p className="text-sm">{t.text}</p>
                    <p className="num text-xs text-muted">{t.when}</p>
                  </div>
                </li>
              ))}
              {!a.complete && (
                <li className="flex gap-3 pt-5 text-sm text-muted">
                  <span aria-hidden className="mt-1 size-[15px] shrink-0 rounded-full border border-dashed border-muted" />
                  Waiting: {a.required - a.records.length === 1 ? "1 more office-bearer" : `${a.required - a.records.length} office-bearers`}
                </li>
              )}
            </ol>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Your decision</p>
            <p className="mt-1 text-sm">{approverStatus(a)}</p>
            <div className="mt-4 hidden lg:block [&>*]:w-full"><ApprovalAction a={a} onStepUp={setStepUp} /></div>
            {a.requestedByMe && <p className="mt-3 text-xs text-muted">You captured this bill, so another office-bearer must approve it.</p>}
            <div className="mt-4 border-t border-mist pt-4">
              {asking ? (
                <div>
                  <label htmlFor="query" className="text-sm font-semibold">Query for Kavya (Steward accountant)</label>
                  <textarea id="query" rows={3} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="For example: please attach the attendance sheet for November." className="mt-2 w-full rounded-lg border border-mist bg-ivory p-3 text-sm focus:border-forest focus:outline-none" />
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" icon={Send} disabled={!query.trim()} onClick={send}>Send query</Button>
                    <Button size="sm" variant="secondary" onClick={() => setAsking(false)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button variant="secondary" size="sm" icon={MessageSquare} className="w-full" onClick={() => setAsking(true)}>Send a query</Button>
              )}
              <p className="mt-2 text-xs text-muted">A query doesn’t stop the clock on the due date. Kavya replies in the trail.</p>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Vendor</p>
            <Link href={`/vendors/${v.id}`} className="mt-1 block font-serif text-xl hover:text-forest hover:underline">{v.name}</Link>
            <p className="text-[13px] text-muted">{v.category}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Contract" value={v.contract && v.contract.ref !== "Proposed" ? `${formatINR(v.contract.amount)} a ${v.contract.per}` : "None"} />
              <Row label="Contract ends" value={v.contract && v.contract.ref !== "Proposed" ? formatDate(v.contract.end) : "Not applicable"} />
              <Row label="Paid this year" value={formatINR(paidThisYear(v.id))} />
            </dl>
          </Card>
        </div>
      </div>

      {!a.complete && !a.approvedByMe && !a.requestedByMe && (
        <div className={cx("sticky bottom-[calc(var(--nav-h)+0.5rem)] z-20 mt-6 flex items-center justify-between gap-3 rounded-lg border border-mist bg-white p-3 lg:hidden")}>
          <div className="min-w-0">
            <Money value={a.amount} className="font-serif text-xl" />
            <p className="truncate text-xs text-muted">{a.stepUp ? "Step-up check needed" : "Routine: one tap"}</p>
          </div>
          <ApprovalAction a={a} onStepUp={setStepUp} />
        </div>
      )}

      <StepUpModal approval={stepUp} onClose={() => setStepUp(null)} />
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <div className={cx("flex items-baseline justify-between gap-4", strong && "border-t border-mist pt-2")}>
      <dt className={cx(muted ? "text-muted" : "text-charcoal", strong && "font-semibold text-charcoal")}>{label}</dt>
      <dd className={cx("num whitespace-nowrap text-right", strong && "font-serif text-lg")}>{value}</dd>
    </div>
  );
}
