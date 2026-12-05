"use client";

import { useState } from "react";
import { CalendarDays, ChevronDown, Download, List, Plus } from "lucide-react";
import { Avatar, Button, Card, Chip, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { daysBetween, formatDate } from "@/lib/format";
import { filings, society, TODAY, type Filing } from "@/lib/sample-data";

const KINDS = [
  { id: "all", label: "All filings" },
  { id: "tds", label: "TDS" },
  { id: "gst", label: "GST" },
  { id: "payroll", label: "Payroll (PF, ESI, PT)" },
  { id: "society", label: "Society returns" },
] as const;

function DueChip({ f }: { f: Filing }) {
  if (f.status === "filed") return <Chip tone="approved">Filed {f.filedOn ? formatDate(f.filedOn) : ""}</Chip>;
  const left = daysBetween(TODAY, f.due);
  if (left < 0) return <Chip tone="overdue">Overdue by {-left} days</Chip>;
  if (left <= 3) return <Chip tone="pending">Due in {left} days</Chip>;
  return <Chip tone="draft">Due in {left} days</Chip>;
}

const statusText: Record<Filing["status"], string> = { pending: "Awaiting sign-off", draft: "Draft prepared", filed: "Filed and verified" };

function FilingRow({ f }: { f: Filing }) {
  const [open, setOpen] = useState(false);
  const initials = f.owner.replace("CA ", "").split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <li className={cx("border-l-4 bg-white", f.status === "filed" ? "border-l-forest" : f.status === "pending" ? "border-l-brass" : "border-l-mist")}>
      <div className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-[1fr_auto] sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <DueChip f={f} />
            <span className="text-muted">{f.form}</span>
          </div>
          <p className="mt-1.5 font-semibold">{f.name}</p>
          <p className="num text-[13px] text-muted">Statutory due date {formatDate(f.due)} · {f.note}</p>
          <div className="mt-2 flex items-center gap-2 text-xs text-muted">
            <Avatar initials={initials} />
            <span><span className="font-semibold text-charcoal">{f.owner}</span> · {statusText[f.status]}</span>
          </div>
        </div>
        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
          {f.amount !== undefined ? <Money value={f.amount} className="font-serif text-xl" /> : <span className="text-sm text-muted">Return</span>}
          <Button variant={f.status === "pending" ? "primary" : "secondary"} size="sm" icon={ChevronDown} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {f.status === "filed" ? "View proof" : f.action ?? "Details"}
          </Button>
        </div>
      </div>
      {open && (
        <div className="mx-5 mb-4 rounded-lg bg-panel p-4 text-[13px] sm:mx-6">
          {f.status === "filed" ? (
            <p>Proof on file: <strong>{f.proof}</strong>. Filed on {formatDate(f.filedOn!)}, before the {formatDate(f.due)} deadline. Stored in the vault and linked to this filing.</p>
          ) : (
            <>
              <p><strong>Steps:</strong> Steward accountant prepares, then CA review, then committee sign-off where payment is involved, then filing and proof upload.</p>
              <p className="mt-1">Current step: {f.status === "pending" ? "committee sign-off on the payment" : "CA review of the draft"}. Tax figures stay drafts until the CA approves them.</p>
            </>
          )}
        </div>
      )}
    </li>
  );
}

function MonthView({ items }: { items: Filing[] }) {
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
                <p key={f.id} className={cx("mt-0.5 truncate rounded px-1 text-[10px] font-semibold sm:text-[11px]", f.status === "pending" ? "bg-brass-tint text-brass-text" : "bg-mist text-charcoal")} title={f.name}>{f.name.split(",")[0]}</p>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default function CompliancePage() {
  const [kind, setKind] = useState<string>("all");
  const [view, setView] = useState<"list" | "month">("list");
  const items = filings.filter((f) => kind === "all" || f.kind === kind).sort((a, b) => Number(a.status === "filed") - Number(b.status === "filed") || a.due.localeCompare(b.due));
  const filed = filings.filter((f) => f.status === "filed").length;
  const drafts = filings.filter((f) => f.status === "draft").length;

  return (
    <>
      <PageTitle
        eyebrow={`Statutory compliance · ${society.fy}`}
        title="Compliance calendar"
        sub="Every TDS, GST, payroll and society filing, with its owner, due date and proof."
        action={
          <>
            <Button variant="secondary" icon={Download} onClick={() => window.print()}>Export register</Button>
            <Button icon={Plus} disabled title="Comes with the tax and filings workspace">Record filing</Button>
          </>
        }
      />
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Late filings this year</p>
          <p className="num font-serif text-[32px] text-forest">0 <span className="font-sans text-sm text-muted">no penalties paid</span></p>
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
