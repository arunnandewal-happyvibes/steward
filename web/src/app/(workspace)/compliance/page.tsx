"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, Download, List } from "lucide-react";
import { ComplianceTabs, DueChip, FILING_STATUS } from "@/components/tax";
import { Avatar, Button, Card, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { society } from "@/lib/sample-data";
import { useFilings, type FilingView } from "@/lib/store";

const KINDS = [
  { id: "all", label: "All filings" },
  { id: "tds", label: "TDS" },
  { id: "gst", label: "GST" },
  { id: "payroll", label: "Payroll (PF, ESI, PT)" },
  { id: "society", label: "Society returns" },
] as const;

function FilingRow({ f }: { f: FilingView }) {
  const initials = f.owner.replace("CA ", "").split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <li className={cx("border-l-4 bg-white", f.status === "filed" ? "border-l-forest" : f.status === "pending" ? "border-l-brass" : "border-l-mist")}>
      <Link href={`/compliance/filings/${f.id}`} className="grid grid-cols-1 gap-3 px-5 py-4 hover:bg-panel/50 sm:grid-cols-[1fr_auto] sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <DueChip f={f} />
            <span className="text-muted">{f.form}</span>
          </div>
          <p className="mt-1.5 font-semibold">{f.name}</p>
          <p className="num text-[13px] text-muted">Due {formatDate(f.due)} · {f.status === "filed" && f.proof ? f.proof : f.note}</p>
          <div className="mt-2 flex items-center gap-2 text-xs text-muted">
            <Avatar initials={initials} />
            <span><span className="font-semibold text-charcoal">{f.owner}</span> · {FILING_STATUS[f.status]}</span>
          </div>
        </div>
        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
          {f.amount !== undefined ? <Money value={f.amount} className="font-serif text-xl" /> : <span className="text-sm text-muted">No payment</span>}
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-forest">
            {f.status === "pending" ? "Review and sign off" : f.status === "filed" ? "View proof" : "Open"} <ChevronRight aria-hidden className="size-4" />
          </span>
        </div>
      </Link>
    </li>
  );
}

function MonthView({ items }: { items: FilingView[] }) {
  const first = new Date(Date.UTC(2026, 11, 1)).getUTCDay(); // December 2026
  const offset = (first + 6) % 7; // Monday-first grid
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const on = (d: number) => items.filter((f) => f.due === `2026-12-${String(d).padStart(2, "0")}`);
  return (
    <Card className="p-4 sm:p-6">
      <p className="mb-3 font-serif text-xl">December 2026</p>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}
        {days.map((d) => {
          const due = on(d);
          const today = d === 5;
          return (
            <div key={d} className={cx("min-h-16 rounded-md border p-1 text-left sm:min-h-20 sm:p-1.5", today ? "border-forest" : "border-mist", due.length ? "bg-white" : "bg-panel/50")}>
              <span className={cx("num text-xs", today && "font-semibold text-forest")}>{d}</span>
              {due.map((f) => (
                <Link href={`/compliance/filings/${f.id}`} key={f.id} className={cx("mt-0.5 block truncate rounded px-1 text-[10px] font-semibold sm:text-[11px]", f.status === "pending" ? "bg-brass-tint text-brass-text" : "bg-mist text-charcoal")} title={f.name}>{f.name.split(",")[0]}</Link>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function CompliancePage() {
  const filings = useFilings();
  const [kind, setKind] = useState<string>("all");
  const [view, setView] = useState<"list" | "month">("list");
  const items = filings.filter((f) => kind === "all" || f.kind === kind).sort((a, b) => Number(a.status === "filed") - Number(b.status === "filed") || a.due.localeCompare(b.due));
  const filed = filings.filter((f) => f.status === "filed").length;
  const drafts = filings.filter((f) => f.status === "draft").length;
  const late = filings.filter((f) => f.status === "filed" && f.filedOn && f.filedOn > f.due).length;

  return (
    <>
      <PageTitle
        eyebrow={`Statutory compliance · ${society.fy}`}
        title="Compliance calendar"
        sub="Every TDS, GST, payroll and society filing, with its owner, due date and proof."
        action={
<Button variant="secondary" icon={Download} onClick={() => window.print()}>Export register</Button>
        }
      />
      <ComplianceTabs />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Filed and verified</p>
          <p className="num font-serif text-[32px]">{filed} <span className="font-sans text-sm text-muted">of {filings.length} this period</span></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">With the CA for review</p>
          <p className="num font-serif text-[32px]">{drafts} <span className="font-sans text-sm text-muted">drafts</span></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Late filings shown here</p>
          <p className="num font-serif text-[32px] text-forest">{late} <span className="font-sans text-sm text-muted">{late ? "filed after the due date" : "every filing on time"}</span></p>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter filings" className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={cx("rounded-full border px-3 py-1.5 text-xs font-semibold", kind === k.id ? "border-forest bg-forest text-white" : "border-mist bg-white hover:bg-panel")}>
              {k.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="View" className="flex rounded-lg border border-mist bg-white p-0.5">
          {([["list", List, "List"], ["month", CalendarDays, "Month"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cx("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold", view === v ? "bg-forest text-white" : "text-muted")}>
              <Icon aria-hidden className="size-3.5" />{label}
            </button>
          ))}
        </div>
      </div>

      {view === "list" ? (
        <Card className="overflow-hidden"><ul className="divide-y divide-mist">{items.map((f) => <FilingRow key={f.id} f={f} />)}</ul></Card>
      ) : (
        <MonthView items={items} />
      )}
      <div className="mt-4"><PrototypeNote>tax rules, forms and due dates are sample data and must be confirmed by a CA before use.</PrototypeNote></div>
    </>
  );
}
