"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CircleCheck, Eye, FileText, Lock, Search, Send, TriangleAlert, X } from "lucide-react";
import { BillingTabs } from "@/components/billing-tabs";
import { Button, Card, CardHeader, Chip, Money, PageTitle, cx } from "@/components/ui";
import { formatDate, formatINR, paise } from "@/lib/format";
import { billingFormula, billingRun, billingTotal, maintenanceFor, people, society, type BillingFlat } from "@/lib/sample-data";
import { useProto } from "@/lib/store";

const flagChip = (f: BillingFlat) =>
  f.flag === "verified" ? <Chip tone="approved">Verified</Chip> : f.flag === "arrears" ? <Chip tone="overdue">Arrears attached</Chip> : <Chip tone="pending">Rate updated</Chip>;

function FlatCard({ f }: { f: BillingFlat }) {
  const [open, setOpen] = useState(false);
  const maint = maintenanceFor(f.sqft);
  const total = paise(maint + f.arrears + f.lateFee);
  return (
    <li className="p-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-serif text-xl text-forest">Flat {f.flat}</p>
            {flagChip(f)}
          </div>
          <p className="num text-sm text-muted">{f.resident}{f.tenant ? " (tenant)" : ""} · {f.sqft.toLocaleString("en-IN")} sq ft</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">Total payable</p>
          <Money value={total} className={cx("font-serif text-2xl", f.arrears ? "text-brick" : "")} />
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-mist pt-3 text-sm">
        <div><dt className="text-xs text-muted">Maintenance</dt><dd><Money value={maint} /></dd></div>
        <div><dt className={cx("text-xs", f.arrears ? "text-brick" : "text-muted")}>Arrears</dt><dd className={f.arrears ? "text-brick" : ""}><Money value={f.arrears} /></dd></div>
        <div><dt className={cx("text-xs", f.lateFee ? "text-brass-text" : "text-muted")}>Late fee ({billingFormula.lateFeeAnnualPct}% a year)</dt><dd className={f.lateFee ? "text-brass-text" : ""}><Money value={f.lateFee} /></dd></div>
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          {f.note ? `${f.note} · ` : ""}Sent by {f.channel}
          {f.arrears > 0 && <> · <Link href={`/collections/dues/${f.flat}`} className="font-semibold text-forest hover:underline">View ledger</Link></>}
        </p>
        <Button variant="secondary" size="sm" icon={Eye} onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? "Hide breakdown" : "Breakdown"}</Button>
      </div>
      {open && (
        <div className="num mt-3 rounded-lg bg-panel p-3 text-[13px]">
          {f.sqft.toLocaleString("en-IN")} sq ft × {formatINR(billingFormula.perSqFt)} = {formatINR(paise(f.sqft * billingFormula.perSqFt))}, plus fixed levy {formatINR(billingFormula.fixedLevy)} = <strong>{formatINR(maint)}</strong>
          {f.arrears > 0 && <> · arrears {formatINR(f.arrears)} · late fee {formatINR(f.lateFee)}</>}
        </div>
      )}
    </li>
  );
}

export default function BillingRunPage() {
  const { billingPublished, publishBilling, role } = useProto();
  const [confirming, setConfirming] = useState(false);
  const [q, setQ] = useState("");
  const flats = billingRun.flats.filter((f) => `${f.flat} ${f.resident} ${f.flag}`.toLowerCase().includes(q.toLowerCase()));
  const canPublish = role === "treasurer";

  return (
    <>
      <PageTitle
        eyebrow={`Billing · ${billingRun.month} · #${billingRun.id}`}
        title="Billing run review"
        sub={`${society.flats} flats · due ${formatDate(billingRun.due)} · ${billingFormula.graceDays}-day grace period`}
        action={billingPublished ? <Chip tone="approved" icon={Lock}>Published and locked</Chip> : <Chip tone="draft">Draft · not yet sent</Chip>}
      />
      <BillingTabs />

      <div className="mb-6 flex items-start gap-3 rounded-lg border border-mist bg-forest-tint p-4 text-sm">
        <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-forest" />
        <p><strong>Checked by {billingRun.reconciledBy}</strong> on {billingRun.reconciledAt}. Prior credits are cleared and every flat is matched to the ledger.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: "Total to bill", value: billingTotal, strong: true },
          { label: "Base maintenance", value: billingRun.base, sub: `average ${formatINR(paise(Math.round(billingRun.base / society.flats / 100) * 100))} a flat` },
          { label: "Carried arrears", value: billingRun.arrears, sub: `${billingRun.arrearsFlats} flats`, tone: "text-brick" },
          { label: "Late fees", value: billingRun.lateFees, sub: `${billingFormula.lateFeeAnnualPct}% a year, pro rata`, tone: "text-brass-text" },
          { label: "Dispute credits", value: paise(-billingRun.disputeCredits), sub: "3 flats" },
        ].map((t) => (
          <Card key={t.label} className={cx("p-4 sm:p-5", t.strong && "col-span-2 border-forest lg:col-span-1")}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">{t.label}</p>
            <Money value={t.value} className={cx("mt-1 block font-serif", t.strong ? "text-[28px]" : "text-2xl", t.tone)} />
            {t.sub && <p className="num text-xs text-muted">{t.sub}</p>}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Rules applied" eyebrow="December 2026 policy" icon={FileText} />
          <ul className="space-y-3 p-5 sm:p-6 text-sm">
            <li className="rounded-lg bg-panel p-3"><p className="font-semibold">Hybrid maintenance formula</p><p className="num text-muted">{formatINR(billingFormula.perSqFt)} per sq ft of carpet area, plus a {formatINR(billingFormula.fixedLevy)} fixed common-amenities levy per flat</p></li>
            <li className="rounded-lg bg-panel p-3"><p className="font-semibold">{billingFormula.graceDays}-day grace period</p><p className="text-muted">Due {formatDate(billingRun.due)}. Late fee at {billingFormula.lateFeeAnnualPct}% a year after that.</p></li>
            <li className="rounded-lg bg-panel p-3"><p className="font-semibold">Delivery</p><p className="text-muted">WhatsApp PDF and email, per each member&apos;s preference</p></li>
          </ul>
        </Card>
        <Card>
          <CardHeader title="Exceptions and changes" icon={TriangleAlert} />
          <ul className="space-y-3 p-5 sm:p-6">
            {billingRun.exceptions.map((e) => (
              <li key={e.title} className="rounded-lg bg-panel p-3 text-sm">
                <div className="flex items-start justify-between gap-3"><p className="font-semibold">{e.title}</p><Chip tone={e.tag === "Credited" ? "approved" : "pending"}>{e.tag}</Chip></div>
                <p className="mt-1 text-muted">{e.body}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Flat-by-flat check" eyebrow={`Showing ${flats.length} sample flats of ${society.flats}`} />
        <div className="border-b border-mist px-5 py-3 sm:px-6">
          <label className="relative block">
            <span className="sr-only">Filter flats</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Filter by flat, resident or status" className="h-10 w-full rounded-lg border border-mist bg-ivory pl-10 pr-3 text-sm focus:border-forest focus:outline-none" />
          </label>
        </div>
        <ul className="divide-y divide-mist">{flats.map((f) => <FlatCard key={f.flat} f={f} />)}</ul>
        {!flats.length && <p className="p-6 text-sm text-muted">No sample flat matches “{q}”.</p>}
      </Card>

      <div className="sticky bottom-[calc(var(--nav-h)+0.5rem)] z-20 mt-6 rounded-lg border border-mist bg-white p-4 lg:bottom-4">
        {billingPublished ? (
          <p className="flex items-center gap-2 text-sm text-forest"><Lock aria-hidden className="size-4" /> Published to {society.flats} flats. This run is locked; corrections are made as adjustments in the next run.</p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Publishes {society.flats} invoices totalling <Money value={billingTotal} className="font-semibold text-charcoal" /> and locks this run.
              {!canPublish && <span className="block text-brass-text">Only the Treasurer can publish. Switch role from the menu at top right.</span>}
            </p>
            <Button icon={Send} disabled={!canPublish} onClick={() => setConfirming(true)}>Publish to {society.flats} flats</Button>
          </div>
        )}
      </div>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 sm:items-center sm:p-6" onClick={() => setConfirming(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="pub-title" onClick={(e) => e.stopPropagation()} className="w-full rounded-t-2xl border border-mist bg-white p-6 sm:max-w-md sm:rounded-lg">
            <div className="flex items-start justify-between">
              <h2 id="pub-title" className="font-serif text-2xl">Publish the December run?</h2>
              <button type="button" aria-label="Close" onClick={() => setConfirming(false)} className="-m-2 rounded-lg p-2 hover:bg-panel"><X className="size-5" /></button>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 text-forest" />{society.flats} invoices, total {formatINR(billingTotal)}</li>
              <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 text-forest" />Checked by {billingRun.reconciledBy}</li>
              <li className="flex gap-2"><Lock aria-hidden className="mt-0.5 size-4 text-forest" />The run locks. Changes after this are adjustments, not edits.</li>
            </ul>
            <p className="mt-4 text-xs text-muted">Recorded in the audit trail as {people[role].name}, {people[role].role}.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
              <Button icon={Send} onClick={() => { publishBilling(); setConfirming(false); }}>Publish</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
