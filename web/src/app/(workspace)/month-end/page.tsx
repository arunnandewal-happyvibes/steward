"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CircleAlert, CircleCheck, Download, Lock, LockKeyhole } from "lucide-react";
import { StepUpDialog } from "@/components/step-up";
import { MonthEndTabs } from "@/components/tax";
import { Button, Card, CardHeader, Chip, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { CLOSE, doneSteps, monthCredits, monthFilings, paymentLines, paymentsTotal, receiptLines, receiptsBase, statementClosing } from "@/lib/close";
import { formatDate, formatINR, paise, sumPaise, type Paise } from "@/lib/format";
import { people, savingsTotal, society } from "@/lib/sample-data";
import { useApprovals, useDues, useFilings, useProto, useReconciliation } from "@/lib/store";

export default function MonthEndPage() {
  const { role, closedPeriods, closePeriod } = useProto();
  const rec = useReconciliation();
  const dues = useDues();
  const { pending } = useApprovals();
  const filings = useFilings();
  const [dialog, setDialog] = useState(false);

  const closed = closedPeriods[CLOSE.period];
  const open = monthCredits.filter((u) => rec.pending.some((p) => p.id === u.id));
  const assigned = monthCredits.filter((u) => !open.includes(u));
  const assignedTotal = sumPaise(assigned.map((u) => u.amount));
  const receipts = paise(receiptsBase + assignedTotal);
  const booksClosing = paise(CLOSE.openingBalance + receipts - paymentsTotal);
  const difference = paise(statementClosing - booksClosing);
  const agreed = difference === 0;
  const isTreasurer = role === "treasurer";
  const dueFilings = monthFilings.map((f) => filings.find((x) => x.id === f.id)!);
  const onTime = dueFilings.filter((f) => f.status === "filed" && f.filedOn && f.filedOn <= f.due).length;

  return (
    <>
      <PageTitle
        eyebrow="Month-end · workflow 5"
        title={`Close ${CLOSE.label}`}
        sub={<span className="num">Due {formatDate(CLOSE.due)}, the fifth working day · prepared by Kavya, reviewed by CA Suresh Rao</span>}
        action={<Button variant="secondary" icon={Download} onClick={() => window.print()}>Download report</Button>}
      />
      <MonthEndTabs />

      {closed && (
        <p role="status" className="mb-6 flex items-start gap-2 rounded-lg border border-forest bg-forest-tint px-4 py-3 text-sm text-forest-deep">
          <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            {CLOSE.label} is closed. Approved by {people[closed.role].name} ({people[closed.role].role}) with a step-up check, {closed.at.toLowerCase()}. Entries dated in November can’t change now without a recorded reopening. The report is shared with members (prototype: nothing is sent).
          </span>
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="order-2 space-y-6 lg:order-1">
          <Card>
            <CardHeader eyebrow={`Committee report · ${society.name}`} title={`${CLOSE.label} at a glance`} action={closed ? <Chip tone="approved" icon={Lock}>Closed</Chip> : <Chip tone="draft">Draft</Chip>} />
            <div className="grid grid-cols-2 gap-5 border-b border-mist p-5 sm:grid-cols-4 sm:p-6">
              <Figure label="Opening balance" value={CLOSE.openingBalance} />
              <Figure label="Received" value={receipts} />
              <Figure label="Paid" value={paymentsTotal} />
              <Figure label="Closing balance" value={booksClosing} strong />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-b border-mist px-5 py-3 text-sm sm:px-6">
              {agreed ? (
                <Chip tone="approved" icon={CircleCheck}>Agrees with the bank statement</Chip>
              ) : (
                <Chip tone="pending" icon={CircleAlert} className="whitespace-normal!">{formatINR(difference)} on the statement isn’t in the books yet</Chip>
              )}
              <span className="num text-xs text-muted">{society.bankAccount}, statement balance at 30 Nov: {formatINR(statementClosing)}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-mist">
              <LineList title="Received" lines={[...receiptLines, ...assigned.map((u) => ({ label: `Bank credit assigned at close, ${formatDate(u.date)}`, amount: u.amount, source: "unmatched entries" }))]} total={receipts} />
              <LineList title="Paid" lines={paymentLines} total={paymentsTotal} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Also for the committee" />
            <ul className="divide-y divide-mist">
              <Fact href="/collections/dues" label="Outstanding dues" value={formatINR(dues.total)} note={`${dues.flats.filter((f) => f.outstanding > 0).length} flats · as of today`} />
              <Fact href="/approvals" label="Bills awaiting approval" value={formatINR(sumPaise(pending.map((a) => a.amount)))} note={`${pending.length} bills, shown as payables`} />
              <Fact href="/compliance" label="Filings due in November" value={`${onTime} of ${dueFilings.length} on time`} note={dueFilings.map((f) => f.name.split(",")[0]).join(", ")} />
              <Fact href="/savings" label="Savings this year, with evidence" value={formatINR(savingsTotal)} note="Reviewed by CA Suresh Rao" />
            </ul>
          </Card>
          <PrototypeNote>receipts and payments other than vendor bills and TDS are sample figures. In the product every line comes from the ledger.</PrototypeNote>
        </div>

        <div className="order-1 space-y-6 lg:order-2 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader eyebrow={`${doneSteps.length + (agreed ? 1 : 0) + (closed ? 1 : 0)} of ${doneSteps.length + 2} done`} title="Close checklist" />
            <ol className="p-5 sm:p-6">
              {doneSteps.map((s) => (
                <Item key={s.id} done title={s.title} sub={`${s.who} · ${formatDate(s.when!)}`} note={s.note} />
              ))}
              <Item
                done={agreed}
                blocked={!agreed}
                title="Bank reconciled to 30 Nov"
                sub={agreed ? `All ${monthCredits.length} November credits assigned` : `${open.length} November ${open.length === 1 ? "credit" : "credits"} not assigned: ${formatINR(sumPaise(open.map((u) => u.amount)))}`}
                note={agreed ? undefined : "The books must agree with the bank statement before the month can close."}
                link={agreed ? undefined : { href: "/collections/unmatched", label: "Assign them in Unmatched entries" }}
              />
              <Item done={!!closed} title="Treasurer approves the report and closes the month" sub={closed ? `${people[closed.role].name} · ${closed.at}` : "Step-up check · then shared with members"} last />
            </ol>
            {!closed && (
              <div className="border-t border-mist p-5 sm:p-6">
                <Button className="w-full" icon={Lock} disabled={!agreed || !isTreasurer} onClick={() => setDialog(true)}>Approve report and close</Button>
                <p className="mt-2 text-xs text-muted">
                  {!isTreasurer
                    ? `Only the Treasurer approves the monthly report. You’re viewing as ${people[role].role}; switch roles from the menu at top right.`
                    : !agreed
                      ? "Available once the bank credits above are assigned."
                      : "After closing, November entries can only change through a recorded reopening."}
                </p>
              </div>
            )}
          </Card>
        </div>
      </div>

      <StepUpDialog
        open={dialog}
        label="Close the month"
        title={`Approve the ${CLOSE.label} report and close the month`}
        confirmLabel="Confirm and close"
        doneTitle={`${CLOSE.label} is closed`}
        doneBody="The report is shared with members. November entries are now locked."
        onConfirm={() => closePeriod(CLOSE.period, CLOSE.label)}
        onClose={() => setDialog(false)}
      >
        <dl className="grid grid-cols-2 gap-3 rounded-lg bg-panel p-4 text-sm">
          <div><dt className="text-xs text-muted">Received</dt><dd><Money value={receipts} /></dd></div>
          <div><dt className="text-xs text-muted">Paid</dt><dd><Money value={paymentsTotal} /></dd></div>
          <div><dt className="text-xs text-muted">Closing balance</dt><dd><Money value={booksClosing} className="font-semibold" /></dd></div>
          <div><dt className="text-xs text-muted">Bank statement</dt><dd className="flex items-center gap-1"><Check aria-hidden className="size-3.5 text-forest" />Agrees</dd></div>
        </dl>
      </StepUpDialog>
    </>
  );
}

function Figure({ label, value, strong }: { label: string; value: Paise; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">{label}</p>
      <Money value={value} className={cx("font-serif text-xl sm:text-2xl", strong && "text-forest")} />
    </div>
  );
}

function LineList({ title, lines, total }: { title: string; lines: { label: string; amount: Paise; source?: string }[]; total: Paise }) {
  return (
    <div className="p-5 sm:p-6">
      <p className="text-sm font-semibold">{title}</p>
      <dl className="mt-3 space-y-2 text-sm">
        {lines.map((l) => (
          <div key={l.label} className="flex items-baseline justify-between gap-4">
            <dt className="min-w-0 text-muted">{l.label}{l.source && <span className="block text-[11px] text-forest">From {l.source}</span>}</dt>
            <dd><Money value={l.amount} /></dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t border-mist pt-2 font-semibold">
          <dt>Total</dt>
          <dd><Money value={total} /></dd>
        </div>
      </dl>
    </div>
  );
}

function Fact({ href, label, value, note }: { href: string; label: string; value: string; note: string }) {
  return (
    <li>
      <Link href={href} className="flex items-start justify-between gap-4 px-5 py-3 hover:bg-panel/50 sm:px-6">
        <div className="min-w-0">
          <p className="font-medium">{label}</p>
          <p className="num text-xs text-muted">{note}</p>
        </div>
        <span className="num whitespace-nowrap font-semibold">{value}</span>
      </Link>
    </li>
  );
}

function Item({ done, blocked, title, sub, note, link, last }: { done?: boolean; blocked?: boolean; title: string; sub?: string; note?: string; link?: { href: string; label: string }; last?: boolean }) {
  return (
    <li className={cx("relative flex gap-3", !last && "pb-4")}>
      {!last && <span aria-hidden className="absolute left-[9px] top-6 bottom-0 w-px bg-mist" />}
      {done ? (
        <Check aria-hidden className="relative mt-0.5 size-[19px] shrink-0 rounded-full bg-forest p-0.5 text-white" />
      ) : blocked ? (
        <CircleAlert aria-hidden className="relative mt-0.5 size-[19px] shrink-0 bg-white text-brass-text" />
      ) : (
        <span aria-hidden className="relative mt-0.5 size-[19px] shrink-0 rounded-full border border-dashed border-muted bg-white" />
      )}
      <div className="min-w-0">
        <p className={cx("text-sm font-semibold", blocked && "text-brass-text")}>
          {title}
          <span className="sr-only">: {done ? "done" : blocked ? "blocked" : "to do"}</span>
        </p>
        {sub && <p className="num text-[13px] text-muted">{sub}</p>}
        {note && <p className="text-xs text-muted">{note}</p>}
        {link && <Link href={link.href} className="mt-1 inline-block text-[13px] font-semibold text-forest">{link.label} →</Link>}
      </div>
    </li>
  );
}
