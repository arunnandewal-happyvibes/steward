"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, CircleAlert, Download, Gavel, MessageSquarePlus, Phone, Send } from "lucide-react";
import { BucketChip, CollectionsTabs } from "@/components/collections";
import { Button, Card, CardHeader, Chip, LinkButton, Money, PageTitle, ProgressBar, cx } from "@/components/ui";
import { formatDate, formatINR, percent } from "@/lib/format";
import { billingRun, society } from "@/lib/sample-data";
import { useDues, useProto } from "@/lib/store";

type View = "all" | "invoice" | "receipt";

export default function FlatLedgerPage() {
  const { flat: raw } = useParams<{ flat: string }>();
  const code = decodeURIComponent(raw ?? "").toUpperCase();
  const dues = useDues();
  const { duesActions, duesAction, notes, addNote } = useProto();
  const [view, setView] = useState<View>("all");
  const [draft, setDraft] = useState("");
  const f = dues.flats.find((x) => x.flat === code);

  if (!f) {
    return (
      <>
        <PageTitle eyebrow="Collections" title={`Flat ${code}`} />
        <CollectionsTabs />
        <Card className="p-6">
          <p className="text-muted">The prototype only holds ledgers for the {dues.flats.length} flats on the dues list.</p>
          <LinkButton href="/collections/dues" variant="secondary" className="mt-4">Back to dues and ageing</LinkButton>
        </Card>
      </>
    );
  }

  const entries = [...f.ledger].reverse().filter((e) => view === "all" || e.kind === view);
  const counts = { all: f.ledger.length, invoice: f.ledger.filter((e) => e.kind === "invoice").length, receipt: f.ledger.filter((e) => e.kind === "receipt").length };
  const action = duesActions[f.flat];
  const nextBill = billingRun.flats.find((b) => b.flat === f.flat);
  const flatNotes = notes[f.flat] ?? [];
  const stageTitle = f.bucket === "90+" ? "Over 90 days: escalation stage" : f.bucket === "61-90" ? "Over 60 days: formal notice stage" : null;
  const primary = f.bucket === "90+" ? { kind: "escalated" as const, label: "Escalate to Secretary", icon: CircleAlert, done: "Escalated" }
    : f.bucket === "61-90" ? { kind: "notice" as const, label: "Send formal notice", icon: Gavel, done: "Notice queued for signature" }
    : { kind: "reminder" as const, label: "Send statement and reminder", icon: Send, done: "Reminder sent" };

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        <Link href="/collections/dues" className="hover:text-forest">Dues and ageing</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span className="text-charcoal">Flat {f.flat}</span>
      </nav>
      <PageTitle
        title={`Flat ledger: ${f.flat.replace("-", "\u2011")}`}
        sub={<span className="num">{f.resident} · {f.owner ? `Tenant (owner ${f.owner})` : "Owner"} · {f.sqft.toLocaleString("en-IN")} sq ft · {formatINR(f.monthly)} a month</span>}
        action={
          <>
            <Button variant="secondary" icon={Download} onClick={() => window.print()}>Download statement</Button>
            {f.outstanding > 0 && (action
              ? <Chip tone="approved" className="self-center">{primary.done} · {action.at}</Chip>
              : <Button icon={primary.icon} variant={primary.kind === "escalated" ? "danger" : "primary"} onClick={() => duesAction([f.flat], primary.kind)}>{primary.label}</Button>)}
          </>
        }
      />
      <CollectionsTabs />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Outstanding</p>
            <BucketChip bucket={f.bucket} />
          </div>
          <Money value={f.outstanding} className={cx("mt-1 block font-serif text-[32px] leading-10", f.bucket === "90+" ? "text-brick" : "")} />
          {f.oldestDue ? <p className="num text-xs text-muted">Oldest unpaid bill due {formatDate(f.oldestDue)} · {f.daysOverdue} days ago</p> : <p className="text-xs text-forest">Nothing due. The account is up to date.</p>}
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Paid in {society.fy}</p>
          <Money value={f.paidThisYear} className="mt-1 block font-serif text-[32px] leading-10" />
          <div className="mt-2"><ProgressBar value={percent(f.paidThisYear, f.billedThisYear)} label="Share of this year's bills paid" /></div>
          <p className="num mt-1 text-xs text-muted">{percent(f.paidThisYear, f.billedThisYear)}% of {formatINR(f.billedThisYear)} billed since April</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Payment pattern</p>
          {f.avgDaysEarly !== undefined ? (
            <>
              <p className="num mt-1 font-serif text-[32px] leading-10">{f.avgDaysEarly} <span className="font-sans text-sm text-muted">days early</span></p>
              <p className="num text-xs text-muted">Before the due date, on average, for bills paid in full this year</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">No bill paid in full yet this year.</p>
          )}
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Contact</p>
          <p className="num mt-2 flex items-center gap-2 text-sm"><Phone aria-hidden className="size-4 text-muted" />{f.phone}</p>
          <p className="mt-1 text-sm">Prefers {f.channel}</p>
          <p className="mt-2 text-xs text-muted">Numbers are masked. Full contact details stay with the Steward team.</p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {stageTitle && (
            <div role="note" className="flex gap-3 rounded-lg border border-brick bg-brick-tint p-4 text-sm">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-brick" />
              <div>
                <p className="font-semibold text-brick">{stageTitle}</p>
                <p className="mt-1">
                  {f.bucket === "90+"
                    ? "The formal notice period has passed. The Secretary decides the next step under the bye-laws."
                    : "A formal notice signed by the Secretary is the next step. If unpaid past 90 days, the account is escalated."}
                </p>
              </div>
            </div>
          )}
          {f.disputed && (
            <div role="note" className="flex gap-3 rounded-lg border border-brass bg-brass-tint p-4 text-sm">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-brass-text" />
              <p><span className="font-semibold">Disputed. </span>{f.disputed}</p>
            </div>
          )}

          <Card>
            <CardHeader title="Account statement" eyebrow={`${society.fy} · newest first`} />
            <div role="group" aria-label="Show entries" className="flex flex-wrap gap-1.5 border-b border-mist px-5 py-3 sm:px-6">
              {([["all", "All entries"], ["invoice", "Bills"], ["receipt", "Payments"]] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={cx("num rounded-full border px-3 py-1.5 text-xs font-semibold", view === id ? "border-forest bg-forest text-white" : "border-mist bg-white hover:bg-panel")}>
                  {label} ({counts[id]})
                </button>
              ))}
            </div>
            <div className="hidden md:block">
              <table className="w-full text-sm">
                <thead className="bg-panel text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                  <tr>
                    <th className="px-5 py-3 sm:px-6">Date</th>
                    <th className="px-3 py-3">Entry</th>
                    <th className="px-3 py-3 text-right">Billed</th>
                    <th className="px-3 py-3 text-right">Paid</th>
                    <th className="px-5 py-3 text-right sm:px-6">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist">
                  {entries.map((e) => (
                    <tr key={e.ref}>
                      <td className="num whitespace-nowrap px-5 py-3 sm:px-6">{formatDate(e.date)}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{e.label}</span>
                          {e.kind === "invoice" ? <Chip tone="draft">Bill</Chip> : <Chip tone="approved">Payment</Chip>}
                        </div>
                        <p className="num text-xs text-muted">{e.ref} · {e.detail}</p>
                      </td>
                      <td className="px-3 py-3 text-right">{e.debit ? <Money value={e.debit} /> : <span className="text-muted">–</span>}</td>
                      <td className="px-3 py-3 text-right text-forest">{e.credit ? <Money value={e.credit} /> : <span className="text-muted">–</span>}</td>
                      <td className="px-5 py-3 text-right font-semibold sm:px-6"><Money value={e.balance} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-mist md:hidden">
              {entries.map((e) => (
                <li key={e.ref} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold">{e.label}</p>
                    <p className="num text-xs text-muted">{formatDate(e.date)} · {e.ref}</p>
                  </div>
                  <div className="text-right">
                    {e.debit ? <Money value={e.debit} className="text-sm" /> : <Money value={e.credit} className="text-sm text-forest" />}
                    <p className="text-[11px] text-muted">{e.kind === "invoice" ? "Bill" : "Payment"} · balance <Money value={e.balance} /></p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">Entries are never edited or deleted. A correction appears as a new entry with its reason.</p>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          {nextBill && (
            <Card className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">On the December bill (draft)</p>
              <p className="mt-2 text-sm">
                Maintenance {formatINR(f.monthly)}
                {nextBill.arrears > 0 && <> plus arrears {formatINR(nextBill.arrears)} and a late fee of {formatINR(nextBill.lateFee)}</>}.
              </p>
              <Link href="/billing" className="mt-2 inline-block text-[13px] font-semibold text-forest">Open the billing run →</Link>
            </Card>
          )}

          <Card>
            <CardHeader title="Committee notes" eyebrow="Visible to the committee and the Steward team" />
            <ul className="divide-y divide-mist">
              {flatNotes.map((n, i) => (
                <li key={`${n.date}-${i}`} className="px-5 py-3.5 sm:px-6">
                  <div className="flex justify-between gap-2 text-xs"><span className="font-semibold">{n.who}</span><span className="num text-muted">{formatDate(n.date)}</span></div>
                  <p className="mt-1 text-sm">{n.text}</p>
                </li>
              ))}
              {!flatNotes.length && <li className="px-5 py-3.5 text-sm text-muted sm:px-6">No notes yet.</li>}
            </ul>
            <form
              className="border-t border-mist p-4 sm:px-6"
              onSubmit={(e) => {
                e.preventDefault();
                addNote(f.flat, draft);
                setDraft("");
              }}
            >
              <label htmlFor="note" className="text-xs font-semibold">Add a note</label>
              <textarea id="note" value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="For example: resident promised payment by 20 Dec" className="mt-1 w-full rounded-lg border border-mist bg-ivory p-3 text-sm focus:border-forest focus:outline-none" />
              <Button type="submit" variant="secondary" size="sm" icon={MessageSquarePlus} disabled={!draft.trim()} className="mt-2">Save note</Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
