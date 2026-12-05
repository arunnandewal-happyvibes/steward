"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, ChevronRight, CircleDot, FileText, Lock, MessageSquare, Upload } from "lucide-react";
import { StepUpDialog } from "@/components/step-up";
import { DueChip, FILING_STATUS } from "@/components/tax";
import { Button, Card, CardHeader, LinkButton, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { formatDate, formatINR, sumPaise } from "@/lib/format";
import { needsStepUp, people, society } from "@/lib/sample-data";
import { useFilings, useProto } from "@/lib/store";
import { defaultTrail, filingTrails, monthLabel } from "@/lib/tax";
import { tdsLinesIn } from "@/lib/vendors";

type Step = { title: string; who?: string; when?: string; state: "done" | "current" | "todo" | "skip" };

/** The month whose deductions a TDS deposit covers: the month before its due date. */
function tdsMonthFor(due: string) {
  const [y, m] = due.split("-").map(Number);
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  return `${py}-${String(pm).padStart(2, "0")}`;
}

export default function FilingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const filings = useFilings();
  const { approveFilingPayment, simulateFiling } = useProto();
  const [stepUp, setStepUp] = useState(false);
  const f = filings.find((x) => x.id === id);

  if (!f) {
    return (
      <>
        <PageTitle eyebrow="Tax and filings" title="Filing not found" />
        <Card className="p-6">
          <p className="text-muted">This filing isn’t in the prototype.</p>
          <LinkButton href="/compliance" variant="secondary" className="mt-4">Back to the calendar</LinkButton>
        </Card>
      </>
    );
  }

  const t = filingTrails[f.id] ?? defaultTrail(f.filedOn);
  const caDone = t.ca.status === "approved";
  const payable = t.needsSignoff && f.amount !== undefined;
  const tdsMonth = f.kind === "tds" && f.amount !== undefined ? tdsMonthFor(f.due) : null;
  const lines = tdsMonth ? tdsLinesIn(tdsMonth) : [];
  const bigPayment = f.amount !== undefined && needsStepUp(f.amount);

  const steps: Step[] = [
    { title: "Prepared", who: t.preparedBy, when: t.preparedOn ? formatDate(t.preparedOn) : undefined, state: "done" },
    { title: "CA review", who: "CA Suresh Rao", when: caDone && t.ca.on ? `Approved ${formatDate(t.ca.on)}` : "In review", state: caDone ? "done" : "current" },
    payable
      ? {
          title: "Committee sign-off for the payment",
          who: f.approvedBy ? `${people[f.approvedBy.role].name} (${people[f.approvedBy.role].role})` : "Any office-bearer",
          when: f.approvedBy ? f.approvedBy.at : f.status === "filed" ? "Before filing" : undefined,
          state: f.approvedBy || f.status === "filed" ? "done" : caDone ? "current" : "todo",
        }
      : { title: "Committee sign-off", who: "Not needed: no payment from the society’s account", state: "skip" },
    { title: f.amount !== undefined ? "Paid and filed" : "Filed", who: f.owner, when: f.status === "filed" && f.filedOn ? formatDate(f.filedOn) : `By ${formatDate(f.due)}`, state: f.status === "filed" ? "done" : f.status === "approved" ? "current" : "todo" },
    { title: "Proof filed in the vault", who: f.status === "filed" ? f.proof : undefined, state: f.status === "filed" ? "done" : "todo" },
  ];

  const decision = (
    <Card className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Where it stands</p>
      <p className="mt-1 font-semibold">{FILING_STATUS[f.status]}</p>
      {f.status === "pending" && caDone && payable && (
        <>
          <p className="mt-2 text-sm text-muted">
            The CA has checked the figures. Approve the payment and Kavya pays it from the {society.bankAccount} before {formatDate(f.due)}, then files the proof.
          </p>
          <Button className="mt-4 w-full" icon={bigPayment ? Lock : Check} onClick={() => (bigPayment ? setStepUp(true) : approveFilingPayment(f.id))}>
            Approve payment of {formatINR(f.amount!)}
          </Button>
          <p className="mt-2 text-xs text-muted">{bigPayment ? "Above the one-tap limit: needs a step-up check." : "One tap. Recorded in the audit trail."}</p>
        </>
      )}
      {f.status === "pending" && !caDone && <p className="mt-2 text-sm text-muted">The CA is still reviewing it. You can approve the payment once the review is done.</p>}
      {f.status === "draft" && <p className="mt-2 text-sm text-muted">Nothing for the committee to do yet. {payable ? "You’ll be asked to approve the payment after the CA’s review." : "This return has no payment, so it needs no committee sign-off."}</p>}
      {f.status === "approved" && (
        <>
          <p className="mt-2 text-sm text-muted">Approved by {people[f.approvedBy!.role].name}, {f.approvedBy!.at.toLowerCase()}. Kavya pays and files it before {formatDate(f.due)}, then uploads the proof.</p>
          <Button variant="secondary" className="mt-4 w-full" icon={Upload} onClick={() => simulateFiling(f.id)}>Simulate: Kavya pays and files</Button>
          <p className="mt-2 text-xs text-brass-text">Prototype only. In the product, the Steward team does this step.</p>
        </>
      )}
      {f.status === "filed" && (
        <p className="mt-2 text-sm text-muted">
          Filed {f.filedOn && formatDate(f.filedOn)}, {f.filedOn && f.filedOn <= f.due ? "on time" : "after the due date"} (due {formatDate(f.due)}). Proof: {f.proof}.
        </p>
      )}
    </Card>
  );

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        <Link href="/compliance" className="hover:text-forest">Tax and filings</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span className="truncate text-charcoal">{f.name}</span>
      </nav>
      <PageTitle title={f.name} sub={<span className="num">{f.form} · due {formatDate(f.due)} · owner {f.owner}</span>} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-2 space-y-6 lg:order-1">
          <Card>
            <CardHeader eyebrow={f.amount !== undefined ? "Amount" : "Return"} title={f.amount !== undefined ? <Money value={f.amount} className="text-[32px] leading-10" /> : "No payment with this return"} action={<DueChip f={f} />} />
            <div className="p-5 sm:p-6">
              {t.basis && <p className="text-sm">{t.basis}</p>}
              <ol className="mt-5">
                {steps.map((s, i) => (
                  <li key={s.title} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < steps.length - 1 && <span aria-hidden className="absolute left-[9px] top-6 bottom-0 w-px bg-mist" />}
                    <StepIcon state={s.state} />
                    <div className="min-w-0">
                      <p className={cx("text-sm font-semibold", s.state === "skip" && "text-muted")}>
                        {s.title}
                        <span className="sr-only">: {s.state === "done" ? "done" : s.state === "current" ? "in progress" : s.state === "skip" ? "not needed" : "to do"}</span>
                      </p>
                      {(s.who || s.when) && <p className="text-[13px] text-muted">{[s.who, s.when].filter(Boolean).join(" · ")}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Card>

          {lines.length > 0 && (
            <Card>
              <CardHeader eyebrow={`Draft rates · ${lines.length} payments`} title={`TDS deducted in ${monthLabel(tdsMonth!)}`} />
              <table className="hidden w-full text-left text-sm sm:table">
                <thead>
                  <tr className="border-b border-mist bg-panel text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                    <th scope="col" className="px-6 py-2.5">Vendor and invoice</th>
                    <th scope="col" className="px-4 py-2.5">Section</th>
                    <th scope="col" className="px-4 py-2.5 text-right">Before GST</th>
                    <th scope="col" className="px-6 py-2.5 text-right">TDS</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.invoice} className="border-b border-mist">
                      <td className="px-6 py-2.5"><Link href={`/vendors/${l.vendorId}`} className="font-medium hover:text-forest hover:underline">{l.vendor.name}</Link><span className="num block text-xs text-muted">{l.invoice} · paid {formatDate(l.paidOn)}</span></td>
                      <td className="px-4 py-2.5 text-muted">{l.section} at {l.rateBp / 100}%</td>
                      <td className="px-4 py-2.5 text-right"><Money value={l.taxable} /></td>
                      <td className="px-6 py-2.5 text-right font-semibold"><Money value={l.tds} /></td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3} className="px-6 py-3 text-right font-semibold">Total to deposit</td>
                    <td className="px-6 py-3 text-right font-serif text-lg"><Money value={sumPaise(lines.map((l) => l.tds))} /></td>
                  </tr>
                </tbody>
              </table>
              <ul className="divide-y divide-mist sm:hidden">
                {lines.map((l) => (
                  <li key={l.invoice} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{l.vendor.name}</p>
                      <p className="num text-xs text-muted">{l.invoice} · {l.section} at {l.rateBp / 100}% of <Money value={l.taxable} /></p>
                    </div>
                    <Money value={l.tds} className="text-sm font-semibold" />
                  </li>
                ))}
                <li className="flex justify-between px-4 py-3 font-semibold"><span>Total to deposit</span><Money value={sumPaise(lines.map((l) => l.tds))} /></li>
              </ul>
            </Card>
          )}

          {(t.ca.comments.length > 0 || t.workingPapers.length > 0) && (
            <Card>
              <CardHeader title="Review notes and working papers" />
              <div className="space-y-4 p-5 sm:p-6">
                {t.ca.comments.map((c) => (
                  <div key={c.text} className="flex gap-3">
                    <MessageSquare aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" />
                    <div>
                      <p className="text-sm">{c.text}</p>
                      <p className="num text-xs text-muted">{c.who} · {formatDate(c.date)}</p>
                    </div>
                  </div>
                ))}
                {t.workingPapers.length > 0 && (
                  <ul className="space-y-2 border-t border-mist pt-4">
                    {t.workingPapers.map((w) => (
                      <li key={w} className="flex items-center gap-2 text-sm"><FileText aria-hidden className="size-4 text-muted" />{w} <span className="text-xs text-muted">(sample)</span></li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          )}
          <PrototypeNote>forms, sections and due dates are sample data. A CA confirms each rule before it is used for a real society.</PrototypeNote>
        </div>

        <div className="order-1 space-y-6 lg:order-2 lg:sticky lg:top-24 lg:self-start">{decision}</div>
      </div>

      {f.amount !== undefined && (
        <StepUpDialog
          open={stepUp}
          label="Tax payment"
          title={`Approve payment of ${f.name}`}
          confirmLabel={`Confirm and approve ${formatINR(f.amount)}`}
          doneTitle="Payment approved"
          doneBody={<>Kavya pays {formatINR(f.amount)} before {formatDate(f.due)} and files the proof.</>}
          onConfirm={() => approveFilingPayment(f.id)}
          onClose={() => setStepUp(false)}
        >
          <p className="rounded-lg bg-panel p-4 text-sm">{f.form} · from the {society.bankAccount}</p>
        </StepUpDialog>
      )}
    </>
  );
}

function StepIcon({ state }: { state: Step["state"] }) {
  if (state === "done") return <Check aria-hidden className="relative mt-0.5 size-[19px] shrink-0 rounded-full bg-forest p-0.5 text-white" />;
  if (state === "current") return <CircleDot aria-hidden className="relative mt-0.5 size-[19px] shrink-0 bg-ivory text-brass-text" />;
  if (state === "skip") return <span aria-hidden className="relative mt-0.5 size-[19px] shrink-0 rounded-full border border-mist bg-white" />;
  return <span aria-hidden className="relative mt-0.5 size-[19px] shrink-0 rounded-full border border-dashed border-muted bg-white" />;
}
