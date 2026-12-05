"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Landmark, Plus, Search, UserPlus } from "lucide-react";
import { contractDaysLeft, useVendorFlags, VendorChips } from "@/components/vendors";
import { Card, LinkButton, Money, PageTitle, Stat, cx } from "@/components/ui";
import { formatDate, formatINR, sumPaise } from "@/lib/format";
import { society } from "@/lib/sample-data";
import { useApprovals, useVendorState } from "@/lib/store";
import { CONTRACT_WARN_DAYS, paidThisYear, tdsLabel, vendors } from "@/lib/vendors";

type Filter = "all" | "attention" | "contracts";

export default function VendorsPage() {
  const flagsFor = useVendorFlags();
  const vs = useVendorState();
  const { pending } = useApprovals();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const rows = vendors.map((v) => ({ v, flags: flagsFor(v), paid: paidThisYear(v.id), open: pending.filter((a) => a.vendorId === v.id) }));
  const paidTotal = sumPaise(rows.map((r) => r.paid));
  const ending = rows.filter((r) => r.flags.includes("contract"));
  const decisions = rows.filter((r) => r.flags.includes("new") || r.flags.includes("bank"));
  const shown = rows
    .filter((r) => (filter === "attention" ? r.flags.length > 0 : filter === "contracts" ? r.flags.includes("contract") : true))
    .filter((r) => !q.trim() || `${r.v.name} ${r.v.category}`.toLowerCase().includes(q.trim().toLowerCase()));

  const FILTERS: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: rows.length },
    { id: "attention", label: "Needs attention", count: rows.filter((r) => r.flags.length).length },
    { id: "contracts", label: "Contracts ending", count: ending.length },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Vendors · workflow 3"
        title="Vendors"
        sub={`${vendors.length} vendors · contracts, tax details, bank accounts and bills`}
        action={<LinkButton href="/approvals/new" icon={Plus}>Capture a bill</LinkButton>}
      />

      <Card className="mb-6 grid grid-cols-2 gap-5 p-5 sm:p-6 lg:grid-cols-4">
        <Stat label="Active vendors" value={rows.filter((r) => vs.vendorApproved(r.v.id)).length} sub={`of ${rows.length} on file`} />
        <Stat label={`Paid in ${society.fy}`} value={formatINR(paidTotal)} sub="Apr to Nov, from paid bills" />
        <Stat label="Contracts ending" value={ending.length} sub={`within ${CONTRACT_WARN_DAYS} days`} tone={ending.length ? "brass" : undefined} />
        <Stat label="Needs a decision" value={decisions.length} sub="New vendors and bank changes" tone={decisions.length ? "brass" : undefined} />
      </Card>

      {decisions.length > 0 && (
        <section aria-label="Needs a decision" className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
          {decisions.map(({ v, flags }) => {
            const bank = flags.includes("bank");
            const Icon = bank ? Landmark : UserPlus;
            return (
              <Link key={v.id} href={`/vendors/${v.id}`} className="flex items-start gap-3 rounded-lg border border-brass bg-white p-4 hover:bg-panel">
                <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-brass-text" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{bank ? `${v.name}: new bank details` : `${v.name}: approve new vendor`}</p>
                  <p className="text-[13px] text-muted">
                    {bank ? "Payments are held until an office-bearer approves the change with a step-up check." : "No bill can be paid until an office-bearer approves this vendor with a step-up check."}
                  </p>
                </div>
                <ChevronRight aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
              </Link>
            );
          })}
        </section>
      )}

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filter vendors" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={cx("min-h-9 rounded-full border px-3 text-[13px] font-semibold", filter === f.id ? "border-forest bg-forest text-white" : "border-mist bg-white text-charcoal hover:bg-panel")}>
              {f.label} <span className="num">({f.count})</span>
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <span className="sr-only">Search vendors</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or category" className="min-h-11 w-full rounded-lg border border-mist bg-white pl-9 pr-3 text-sm focus:border-forest focus:outline-none" />
        </label>
      </div>

      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted">No vendors match.</p>
        ) : (
          <>
            <table className="hidden w-full text-left lg:table">
              <thead>
                <tr className="border-b border-mist bg-panel text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                  <th scope="col" className="px-6 py-3">Vendor</th>
                  <th scope="col" className="px-4 py-3">Contract</th>
                  <th scope="col" className="px-4 py-3">TDS (draft)</th>
                  <th scope="col" className="px-4 py-3 text-right">Paid this year</th>
                  <th scope="col" className="px-4 py-3 text-right">Open bills</th>
                  <th scope="col" className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ v, flags, paid, open }) => (
                  <tr key={v.id} className="border-b border-mist last:border-0 hover:bg-panel/50">
                    <td className="px-6 py-3">
                      <Link href={`/vendors/${v.id}`} className="font-semibold hover:text-forest hover:underline">{v.name}</Link>
                      <p className="text-xs text-muted">{v.category}</p>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {v.contract && v.contract.ref !== "Proposed" ? (
                        <>
                          <Money value={v.contract.amount} /> <span className="text-muted">a {v.contract.per}</span>
                          <p className="num text-xs text-muted">Ends {formatDate(v.contract.end)}</p>
                        </>
                      ) : (
                        <span className="text-muted">{v.status === "new" ? "Proposed" : v.id === "hydrotech" ? "Purchase order" : "Rate card"}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted">{tdsLabel(v)}</td>
                    <td className="px-4 py-3 text-right"><Money value={paid} /></td>
                    <td className="num px-4 py-3 text-right text-sm">{open.length ? <Link href="/approvals" className="font-semibold text-forest hover:underline">{open.length} · {formatINR(sumPaise(open.map((a) => a.amount)))}</Link> : <span className="text-muted">None</span>}</td>
                    <td className="px-6 py-3"><VendorChips v={v} flags={flags} /></td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-mist lg:hidden">
              {shown.map(({ v, flags, paid, open }) => {
                const d = contractDaysLeft(v);
                return (
                  <li key={v.id}>
                    <Link href={`/vendors/${v.id}`} className="block px-4 py-4 hover:bg-panel/50 sm:px-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold">{v.name}</p>
                          <p className="text-[13px] text-muted">{v.category}{d !== null && v.contract ? ` · ${formatINR(v.contract.amount)} a ${v.contract.per}` : ""}</p>
                        </div>
                        <div className="text-right">
                          <Money value={paid} className="font-serif text-lg" />
                          <p className="text-xs text-muted">paid this year</p>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <VendorChips v={v} flags={flags} />
                        {open.length > 0 && <span className="num text-xs font-semibold text-forest">{open.length} open {open.length === 1 ? "bill" : "bills"}</span>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>
      <p className="mt-4 text-xs text-muted">TDS sections and rates are drafts until CA Suresh Rao confirms them for each vendor. Paid-this-year totals are the sum of the bills paid since 1 Apr 2026.</p>
    </>
  );
}
