"use client";

import Link from "next/link";
import { CalendarClock, ChevronRight, CircleCheck, CircleHelp, Clock, Download, FileText } from "lucide-react";
import { MonthEndTabs } from "@/components/tax";
import { Button, Card, CardHeader, Chip, PageTitle, PrototypeNote, ProgressBar } from "@/components/ui";
import { AUDIT_STATUS_LABEL, auditor, CLOSE, CLOSED_BEFORE, lastYear, type AuditItem, type AuditStatus } from "@/lib/close";
import { formatINR, percent } from "@/lib/format";
import { savingsItems, savingsTotal, society } from "@/lib/sample-data";
import { useApprovals, useFilings, useProto, useVendorState } from "@/lib/store";
import { TDS_QUARTERS } from "@/lib/tax";
import { vendors } from "@/lib/vendors";

const ORDER: AuditStatus[] = ["decision", "progress", "later", "ready"];

function StatusChip({ s }: { s: AuditStatus }) {
  if (s === "ready") return <Chip tone="approved" icon={CircleCheck}>{AUDIT_STATUS_LABEL[s]}</Chip>;
  if (s === "decision") return <Chip tone="pending" icon={CircleHelp}>{AUDIT_STATUS_LABEL[s]}</Chip>;
  if (s === "progress") return <Chip tone="info" icon={Clock}>{AUDIT_STATUS_LABEL[s]}</Chip>;
  return <Chip tone="draft" icon={CalendarClock}>{AUDIT_STATUS_LABEL[s]}</Chip>;
}

export default function AuditPackPage() {
  const { closedPeriods } = useProto();
  const vs = useVendorState();
  const filings = useFilings();
  const { all } = useApprovals();

  const closedMonths = CLOSED_BEFORE.length + (closedPeriods[CLOSE.period] ? 1 : 0);
  const approvedVendors = vendors.filter((v) => vs.vendorApproved(v.id)).length;
  const tdsNov = filings.find((f) => f.id === "f-tds-nov")!;
  const challans = 7 + (tdsNov.status === "filed" ? 1 : 0);
  const returnsFiled = TDS_QUARTERS.filter((q) => q.filedOn).length;
  const membrane = all.find((a) => a.id === "ap-hydrotech");

  const items: AuditItem[] = [
    { id: "closes", title: "Monthly closes and committee reports", detail: `${closedMonths} of 12 months closed and signed by the Treasurer.`, owner: "Kavya, Treasurer", status: "progress", href: "/month-end" },
    { id: "brs", title: "Bank reconciliation statements", detail: `${closedMonths} of 12 monthly statements reconciled and filed.`, owner: "Kavya", status: "progress", href: "/collections" },
    { id: "dues", title: "Member dues register and ageing", detail: "Kept live from the flat ledgers. Exported at year end.", owner: "Kavya", status: "ready", href: "/collections/dues" },
    { id: "vendors", title: "Vendor files", detail: `Contract or quotes, PAN, GST certificate or declaration, and bank proof: ${approvedVendors} of ${vendors.length} vendors complete${approvedVendors < vendors.length ? " (Kaveri Pest Control awaits approval)" : ""}.`, owner: "Kavya", status: approvedVendors === vendors.length ? "ready" : "progress", href: "/vendors" },
    { id: "tds", title: "TDS challans and quarterly returns", detail: `${challans} monthly challans deposited. ${returnsFiled} of 4 quarterly returns filed; Q3 is due 31 Jan 2027.`, owner: "CA Suresh Rao", status: "progress", href: "/compliance/tax" },
    { id: "16a", title: "Form 16A certificates to vendors", detail: `Issued for ${returnsFiled} quarters. Issued after each quarterly return.`, owner: "CA Suresh Rao", status: "progress", href: "/compliance/tax" },
    { id: "gst", title: "GST returns and reconciliation", detail: "Monthly returns filed to October. Whether GST applies to maintenance above ₹7,500 is open with the CA.", owner: "CA Suresh Rao", status: "decision", href: "/compliance/tax" },
    { id: "assets", title: "Fixed asset register", detail: membrane?.complete ? "STP membrane (₹84,500) approved; added to the register once paid." : "STP membrane (₹84,500) awaits approval; added to the register once approved and paid.", owner: "Kavya", status: "progress", href: "/approvals/ap-hydrotech" },
    { id: "fd", title: "Fixed deposits and sinking fund", detail: "2 fixed deposit certificates and the bank’s balance confirmation at 30 Sep (sample).", owner: "Treasurer", status: "ready" },
    { id: "minutes", title: "Committee minutes approving budget and major spends", detail: "6 of 8 meetings’ minutes signed. The October and November minutes need the Secretary’s signature.", owner: "Secretary", status: "progress" },
    { id: "savings", title: "Savings evidence file", detail: `${savingsItems.length} items worth ${formatINR(savingsTotal)}, each with its proof, reviewed by CA Suresh Rao.`, owner: "CA Suresh Rao", status: "ready", href: "/savings" },
    { id: "itr", title: "Income-tax return", detail: "Prepared after the audit. The form, due date and whether mutuality applies are for the CA to confirm.", owner: "CA Suresh Rao", status: "later" },
  ].sort((a, b) => ORDER.indexOf(a.status as AuditStatus) - ORDER.indexOf(b.status as AuditStatus)) as AuditItem[];

  const ready = items.filter((i) => i.status === "ready").length;
  const pct = percent(ready, items.length);

  return (
    <>
      <PageTitle
        eyebrow="Annual audit · workflow 6"
        title={`Audit and income-tax pack, ${society.fy}`}
        sub="Built through the year, so the auditor’s checklist is ready when the year ends on 31 Mar 2027."
        action={<Button variant="secondary" icon={Download} onClick={() => window.print()}>Download checklist</Button>}
      />
      <MonthEndTabs />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Ready for the auditor</p>
                <p className="num font-serif text-[32px] leading-10">{ready} of {items.length} <span className="font-sans text-sm text-muted">items</span></p>
              </div>
              <p className="text-sm text-muted">{auditor.firm}</p>
            </div>
            <div className="mt-3"><ProgressBar value={pct} label={`${pct}% ready for the auditor`} /></div>
            <p className="mt-2 text-xs text-muted">Counts only items that are complete for the whole year. Items that grow every month stay in progress until March.</p>
          </Card>

          <Card>
            <CardHeader title="Auditor’s checklist" />
            <ul className="divide-y divide-mist">
              {items.map((i) => {
                const body = (
                  <div className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-start sm:gap-4 sm:px-6">
                    <div className="min-w-0">
                      <p className="font-semibold">{i.title}</p>
                      <p className="text-[13px] text-muted">{i.detail}</p>
                      <p className="mt-1 text-xs text-muted">Owner: {i.owner}</p>
                    </div>
                    <div className="flex items-center gap-1 sm:justify-end">
                      <StatusChip s={i.status} />
                      {i.href && <ChevronRight aria-hidden className="size-4 text-muted" />}
                    </div>
                  </div>
                );
                return <li key={i.id}>{i.href ? <Link href={i.href} className="block hover:bg-panel/50">{body}</Link> : body}</li>;
              })}
            </ul>
          </Card>
          <PrototypeNote>the checklist, forms and due dates are sample data. The CA confirms what the society must file and when.</PrototypeNote>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Statutory auditor</p>
            <p className="mt-1 font-semibold">{auditor.firm}</p>
            <p className="text-[13px] text-muted">{auditor.appointed}</p>
          </Card>
          <Card>
            <CardHeader eyebrow="Last year, complete" title={lastYear.fy} />
            <ul className="divide-y divide-mist">
              {lastYear.items.map((i) => (
                <li key={i.title} className="flex gap-3 px-5 py-3 sm:px-6">
                  <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{i.title}</p>
                    <p className="text-xs text-muted">{i.detail}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><FileText aria-hidden className="size-3" />{i.proof}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">Kept in the vault, so the next committee inherits the full record.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
