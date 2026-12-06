"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, CircleCheck, CircleHelp, FileText } from "lucide-react";
import { ComplianceTabs, DueChip } from "@/components/tax";
import { Card, CardHeader, Chip, Money, PageTitle, Stat, cx } from "@/components/ui";
import { formatDate, formatINR, sumPaise, type Paise } from "@/lib/format";
import { society } from "@/lib/sample-data";
import { useFilings } from "@/lib/store";
import { gstMaintenanceAnalysis, GST_MAINTENANCE_LIMIT, GST_TURNOVER_LIMIT, SOCIETY_GSTIN, TDS_QUARTERS, tdsMonths } from "@/lib/tax";
import { tdsRegister } from "@/lib/vendors";

type Tab = "tds" | "gst";

export default function TaxWorkspacePage() {
  const [tab, setTab] = useState<Tab>("tds");
  return (
    <>
      <PageTitle eyebrow={`Tax and filings · ${society.fy}`} title="TDS and GST" sub="What was deducted, deposited and filed, and the open questions with the CA." />
      <ComplianceTabs />
      <p className="mb-6 flex items-start gap-2 rounded-lg border border-mist bg-white px-4 py-3 text-[13px] text-muted">
        <Chip tone="draft">Draft</Chip>
        <span>Sections, rates, thresholds and due dates on this screen are drafts. CA Suresh Rao confirms each rule before it is used for a real society.</span>
      </p>
      <div role="tablist" aria-label="Tax" className="mb-6 inline-flex rounded-lg border border-mist bg-white p-0.5">
        {(["tds", "gst"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cx("min-h-9 rounded-md px-4 text-sm font-semibold", tab === t ? "bg-forest text-white" : "text-muted hover:text-charcoal")}>
            {t === "tds" ? "TDS" : "GST"}
          </button>
        ))}
      </div>
      {tab === "tds" ? <TdsView /> : <GstView />}
    </>
  );
}

function TdsView() {
  const filings = useFilings();
  const byId = (id: string) => filings.find((f) => f.id === id)!;
  const nov = byId("f-tds-nov");
  const oct = byId("f-tds-oct");
  const total = sumPaise(tdsMonths.map((m) => m.deducted));
  const deposited = sumPaise(tdsMonths.filter((m) => m.ym !== "2026-11" || nov.status === "filed").map((m) => m.deducted));

  const byVendor = useMemo(() => {
    const map = new Map<string, { name: string; id: string; section: string | null; rate: number; count: number; paid: Paise; tds: Paise }>();
    for (const l of tdsRegister) {
      const r = map.get(l.vendorId) ?? { name: l.vendor.name, id: l.vendorId, section: l.section, rate: l.rateBp, count: 0, paid: 0 as Paise, tds: 0 as Paise };
      r.count += 1;
      r.paid = (r.paid + l.amount) as Paise;
      r.tds = (r.tds + l.tds) as Paise;
      map.set(l.vendorId, r);
    }
    return [...map.values()].sort((a, b) => b.tds - a.tds);
  }, []);

  return (
    <div className="space-y-6">
      <Card className="grid grid-cols-2 gap-5 p-5 sm:p-6 lg:grid-cols-4">
        <Stat label="Deducted this year" value={formatINR(total)} sub="Apr to Nov, from vendor payments" />
        <Stat label="Deposited" value={formatINR(deposited)} sub="Challans on file" />
        <Stat label="Next deposit" value={formatINR(nov.amount ?? (0 as Paise))} sub={`Due ${formatDate(nov.due)}`} tone={nov.status === "filed" ? undefined : "brass"} />
        <Stat label="Quarterly returns" value={`${TDS_QUARTERS.filter((q) => q.filedOn).length} of 4`} sub="Q3 due 31 Jan 2027" />
      </Card>

      <Card>
        <CardHeader eyebrow="Deposit by the 7th of the next month" title="Monthly deposits" />
        <ul className="divide-y divide-mist">
          {[...tdsMonths].reverse().map((m) => {
            const f = m.ym === "2026-11" ? nov : m.ym === "2026-10" ? oct : null;
            return (
              <li key={m.ym}>
                {f ? (
                  <Link href={`/compliance/filings/${f.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-panel/50 sm:grid-cols-[1fr_auto_auto_auto] sm:px-6">
                    <MonthCell label={m.label} lines={m.lines} />
                    <Money value={m.deducted} className="text-right font-semibold sm:order-last" />
                    <span className="num text-xs text-muted sm:text-right">Due {formatDate(m.due)}</span>
                    <span className="flex items-center justify-end gap-1"><DueChip f={f} /><ChevronRight aria-hidden className="size-4 text-muted" /></span>
                  </Link>
                ) : (
                  <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[1fr_auto_auto_auto] sm:px-6">
                    <MonthCell label={m.label} lines={m.lines} />
                    <Money value={m.deducted} className="text-right font-semibold sm:order-last" />
                    <span className="num text-xs text-muted sm:text-right">Due {formatDate(m.due)}</span>
                    <span className="flex justify-end pr-5">{m.deducted > 0 ? <Chip tone="approved" icon={CircleCheck}>Deposited</Chip> : <Chip tone="draft">Nothing due</Chip>}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">Each month is the sum of the TDS on that month’s vendor payments, so it always agrees with the register below. Challans for April to September are sample records.</p>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Form 26Q" title="Quarterly returns" />
          <ul className="divide-y divide-mist">
            {TDS_QUARTERS.map((q) => (
              <li key={q.q} className="flex items-start justify-between gap-3 px-5 py-3 sm:px-6">
                <div className="min-w-0">
                  <p className="font-semibold">{q.q} <span className="font-normal text-muted">· {q.label}</span></p>
                  <p className="num text-xs text-muted">{q.filedOn ? `Filed ${formatDate(q.filedOn)}, due ${formatDate(q.due)}` : `Due ${formatDate(q.due)}`} · {q.form16a ? "Form 16A issued to vendors" : "Form 16A after filing"}</p>
                </div>
                <div className="text-right">
                  <Money value={q.deducted} className="font-semibold" />
                  <div className="mt-1">{q.filedOn ? <Chip tone="approved" icon={CircleCheck}>Filed</Chip> : <Chip tone="draft">Being prepared</Chip>}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader eyebrow="This year, by vendor" title="TDS register" />
          <ul className="divide-y divide-mist">
            {byVendor.map((r) => (
              <li key={r.id}>
                <Link href={`/vendors/${r.id}`} className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-panel/50 sm:px-6">
                  <div className="min-w-0">
                    <p className="font-medium">{r.name}</p>
                    <p className="num text-xs text-muted">{r.section ? `Section ${r.section} at ${r.rate / 100}%` : "No TDS: goods"} · {r.count} {r.count === 1 ? "payment" : "payments"} · <Money value={r.paid} /></p>
                  </div>
                  <Money value={r.tds} className="font-semibold" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function MonthCell({ label, lines }: { label: string; lines: number }) {
  return (
    <div className="min-w-0">
      <p className="font-medium">{label}</p>
      <p className="text-xs text-muted">{lines} {lines === 1 ? "payment" : "payments"} with TDS</p>
    </div>
  );
}

function GstView() {
  const filings = useFilings();
  const gst = filings.filter((f) => f.kind === "gst").sort((a, b) => b.due.localeCompare(a.due));
  const a = gstMaintenanceAnalysis();
  return (
    <div className="space-y-6">
      <Card className="border-brass">
        <CardHeader eyebrow="Open question with CA Suresh Rao" title="Does GST apply to maintenance?" icon={CircleHelp} />
        <div className="p-5 sm:p-6">
          <p className="text-sm">
            The draft rule: once the society’s annual turnover passes <Money value={GST_TURNOVER_LIMIT} />, a member whose maintenance is above <Money value={GST_MAINTENANCE_LIMIT} /> a month pays GST at 18% on the whole amount, not only the part above the limit. The CA must confirm this, and how it applies to Amberwood, before any bill carries GST.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Stat label="Maintenance turnover" value={formatINR(a.annualTurnover)} sub="a year, from the billing formula" />
            <Stat label="Flats above the limit" value={`${a.aboveFlats} of ${a.totalFlats}`} sub={`${a.above.length} flat sizes, from ${a.above[0]?.sqft.toLocaleString("en-IN")} sq ft`} tone="brass" />
            <Stat label="18% on their bills" value={formatINR(a.illustrative)} sub="a month, if the rule applies" />
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead>
                <tr className="border-b border-mist text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                  <th scope="col" className="py-2 pr-3">Flat size</th>
                  <th scope="col" className="py-2 pr-3 text-right">Flats</th>
                  <th scope="col" className="py-2 pr-3 text-right">Maintenance a month</th>
                  <th scope="col" className="py-2">Against ₹7,500</th>
                </tr>
              </thead>
              <tbody>
                {a.rows.map((r) => (
                  <tr key={r.sqft} className="border-b border-mist last:border-0">
                    <td className="num py-2 pr-3">{r.sqft.toLocaleString("en-IN")} sq ft</td>
                    <td className="num py-2 pr-3 text-right">{r.count}</td>
                    <td className="py-2 pr-3 text-right"><Money value={r.monthly} /></td>
                    <td className="py-2">{r.monthly > GST_MAINTENANCE_LIMIT ? <Chip tone="pending">Above</Chip> : <Chip tone="draft">At or below</Chip>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] text-muted">
            Not charged today: the billing run adds no GST until the CA confirms. This is a draft analysis for the CA, not a computed tax.{" "}
            <Link href="/billing/formula" className="font-semibold text-forest">See the billing formula →</Link>
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader eyebrow={`GSTIN ${SOCIETY_GSTIN}`} title="GST returns" />
        <ul className="divide-y divide-mist">
          {gst.map((f) => (
            <li key={f.id}>
              <Link href={`/compliance/filings/${f.id}`} className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-panel/50 sm:px-6">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium"><FileText aria-hidden className="size-4 text-muted" />{f.name}</p>
                  <p className="num text-xs text-muted">Due {formatDate(f.due)} · {f.note}</p>
                </div>
                <DueChip f={f} />
              </Link>
            </li>
          ))}
        </ul>
        <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">GST amounts appear once the CA finalises each return. Amounts aren’t shown before that, because the system can’t back them up.</p>
      </Card>
    </div>
  );
}
