"use client";

import { useState } from "react";
import { CircleCheck, Download, FileCheck, Maximize, ShieldCheck } from "lucide-react";
import { Button, Card, CardHeader, Chip, Money, PageTitle, cx } from "@/components/ui";
import { formatDate, formatINR, rupees } from "@/lib/format";
import { people, savingsItems, savingsReview, savingsTotal, society } from "@/lib/sample-data";

export default function SavingsPage() {
  const [filter, setFilter] = useState<string>("all");
  const shown = filter === "all" ? savingsItems : savingsItems.filter((s) => s.id === filter);
  const penaltiesPaid = rupees(0);

  return (
    <>
      <PageTitle
        eyebrow="Financial governance · AGM 2026-27"
        title="Savings and proof report"
        sub={`What ${society.name} saved or avoided in ${society.fy}, with the evidence for each item.`}
        action={
          <>
            <Button variant="secondary" icon={Maximize} onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>Present</Button>
            <Button icon={Download} onClick={() => window.print()}>Download PDF</Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-mist bg-white px-3 py-1.5 text-xs">
          <ShieldCheck aria-hidden className="size-4 text-forest" /> Reviewed by <strong className="font-semibold">{savingsReview.reviewer}</strong> on {formatDate(savingsReview.date)}
        </span>
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
          {[{ id: "all", shortLabel: "All categories" }, ...savingsItems].map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={filter === c.id}
              onClick={() => setFilter(c.id)}
              className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold", filter === c.id ? "border-forest bg-forest text-white" : "border-mist bg-white text-charcoal hover:bg-panel")}
            >
              {c.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-5">
          <Chip tone="pending" icon={FileCheck}>AGM summary · draft until signed</Chip>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Saved or avoided this year</p>
          <p className="num font-serif text-[48px] leading-[56px] text-brass-text">{formatINR(savingsTotal)}</p>
          <p className="mt-1 text-sm text-forest">No late-filing penalties paid in {society.fy}</p>
          <p className="mt-4 text-sm text-muted">
            Every amount below links to a filing acknowledgement, challan, invoice trail or utility order held in the vault. Items without evidence are not counted.
          </p>
        </Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {savingsItems.map((s) => (
            <Card key={s.id} className="p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{s.label}</p>
              <Money value={s.amount} className="mt-1 block font-serif text-[28px]" />
              <p className="mt-1 text-[13px] text-muted">{s.title}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-forest"><CircleCheck aria-hidden className="size-3.5" />{s.status}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader title={`${society.fy}: penalties paid compared with penalties avoided`} />
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <div className="rounded-lg bg-panel p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Penalties actually paid</p>
            <Money value={penaltiesPaid} className="mt-1 block font-serif text-[40px]" />
            <p className="text-[13px] text-muted">No penalty or late fee paid this year</p>
          </div>
          <div className="rounded-lg bg-forest p-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-white/75">Avoided or recovered with Steward</p>
            <Money value={savingsTotal} className="mt-1 block font-serif text-[40px]" />
            <p className="text-[13px] text-white/75">Calculated from the 4 evidence records below</p>
          </div>
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Proof ledger" eyebrow={`${shown.length} of ${savingsItems.length} items`} />
        <ul className="divide-y divide-mist">
          {shown.map((s) => (
            <li key={s.id} className="grid grid-cols-1 gap-4 px-5 py-5 sm:px-6 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Chip tone="approved">{s.status}</Chip>
                  <span className="num text-muted">{formatDate(s.date)}</span>
                  <span className="font-semibold uppercase tracking-[0.05em] text-brass-text">{s.category}</span>
                </div>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg bg-panel p-3 text-[13px]"><p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">What happened</p>{s.whatHappened}</div>
                  <div className="rounded-lg bg-panel p-3 text-[13px]"><p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">How it was caught</p>{s.howCaught}</div>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><FileCheck aria-hidden className="size-3.5 text-forest" />Evidence: {s.evidence}</p>
                {s.method && <p className="mt-1 text-xs text-muted"><span className="font-semibold text-charcoal">How the amount is worked out:</span> {s.method}</p>}
              </div>
              <div className="lg:text-right">
                <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">Saved</p>
                <Money value={s.amount} className="font-serif text-2xl text-brass-text" />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-mist px-5 py-3 text-sm sm:px-6">
          <span className="text-muted">Total of evidence records</span>
          <Money value={savingsTotal} className="font-semibold" />
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Committee certificate" eyebrow="For the AGM record" action={<Chip tone="pending">Awaiting AGM</Chip>} />
        <div className="grid grid-cols-1 gap-4 p-5 sm:p-6 md:grid-cols-3">
          {[
            { label: "Treasurer", who: people.treasurer.name, note: "Signed 01 Dec 2026" },
            { label: "President", who: people.president.name, note: "Signed 01 Dec 2026" },
            { label: "Reviewed by", who: savingsReview.firm, note: `${savingsReview.reviewer}, ${formatDate(savingsReview.date)}` },
          ].map((s) => (
            <div key={s.label} className="rounded-lg bg-panel p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{s.label}</p>
              <p className="mt-2 font-serif text-xl">{s.who}</p>
              <p className="mt-1 text-xs text-muted">{s.note}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
