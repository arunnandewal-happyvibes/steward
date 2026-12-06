"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, Download, Gavel, Search, Send } from "lucide-react";
import { BucketChip, CollectionsTabs } from "@/components/collections";
import { Button, Card, Chip, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { BUCKETS, type BucketId, type FlatDues } from "@/lib/dues";
import { formatDate, formatINR, percent } from "@/lib/format";
import { billingFormula, society } from "@/lib/sample-data";
import { useDues, useProto, type DuesAction } from "@/lib/store";

type Filter = "all" | BucketId | "tenanted" | "disputed";

const canRemind = (f: FlatDues) => f.bucket === "0-30" || f.bucket === "31-60";

function actionFor(f: FlatDues): { kind: DuesAction["kind"]; label: string; done: string } {
  if (f.bucket === "90+") return { kind: "escalated", label: "Escalate to Secretary", done: "Escalated" };
  if (f.bucket === "61-90") return { kind: "notice", label: "Send formal notice", done: "Notice queued for signature" };
  return { kind: "reminder", label: "Send reminder", done: "Reminder sent" };
}

function LastContact({ f, action }: { f: FlatDues; action?: DuesAction }) {
  if (action) {
    const a = actionFor(f);
    return (
      <div className="text-xs">
        <p className="font-semibold text-forest">{a.done}</p>
        <p className="text-muted">{action.at} · {action.by}</p>
      </div>
    );
  }
  if (!f.lastReminder) return <Chip tone="draft" icon={false}>Not sent yet</Chip>;
  return (
    <div className="text-xs">
      <p className="num">{formatDate(f.lastReminder.date)}</p>
      <p className="text-muted">{f.lastReminder.what} · {f.channel}</p>
    </div>
  );
}

function ActionButton({ f, action }: { f: FlatDues; action?: DuesAction }) {
  const { duesAction } = useProto();
  const a = actionFor(f);
  if (action) return <Chip tone="approved">{a.done}</Chip>;
  return (
    <Button
      size="sm"
      variant={a.kind === "escalated" ? "danger" : "primary"}
      icon={a.kind === "escalated" ? CircleAlert : a.kind === "notice" ? Gavel : Send}
      onClick={() => duesAction([f.flat], a.kind)}
      aria-label={`${a.label}: flat ${f.flat}`}
    >
      {a.label}
    </Button>
  );
}

function exportCsv(rows: FlatDues[], actions: Record<string, DuesAction>) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = ["Flat", "Resident", "Owner (if tenanted)", "Outstanding (INR)", "Oldest unpaid due", "Days overdue", "Ageing", "Last contact"];
  const lines = rows.map((f) => {
    const act = actions[f.flat];
    const last = act ? `${actionFor(f).done}, ${act.at}` : f.lastReminder ? `${formatDate(f.lastReminder.date)} ${f.lastReminder.what}` : "Not sent yet";
    return [f.flat, f.resident, f.owner ?? "", (f.outstanding / 100).toFixed(2), f.oldestDue ? formatDate(f.oldestDue) : "", String(f.daysOverdue), BUCKETS.find((b) => b.id === f.bucket)?.label ?? "", last].map(esc).join(",");
  });
  const blob = new Blob([[header.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "amberwood-dues-ageing.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function DuesScreen() {
  const params = useSearchParams();
  const initial = (params.get("bucket") as Filter | null) ?? "all";
  const [filter, setFilter] = useState<Filter>(BUCKETS.some((b) => b.id === initial) ? initial : "all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const dues = useDues();
  const { duesActions, duesAction } = useProto();

  const counts: Record<Filter, number> = {
    all: dues.overdue.length,
    "0-30": dues.buckets[0].flats,
    "31-60": dues.buckets[1].flats,
    "61-90": dues.buckets[2].flats,
    "90+": dues.buckets[3].flats,
    tenanted: dues.overdue.filter((f) => f.owner).length,
    disputed: dues.overdue.filter((f) => f.disputed).length,
  };

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return dues.overdue.filter((f) => {
      const byFilter = filter === "all" || f.bucket === filter || (filter === "tenanted" && !!f.owner) || (filter === "disputed" && !!f.disputed);
      const byText = !term || `${f.flat} ${f.resident} ${f.owner ?? ""}`.toLowerCase().includes(term);
      return byFilter && byText;
    });
  }, [dues.overdue, filter, q]);

  const remindable = rows.filter((f) => canRemind(f) && !duesActions[f.flat]);
  const chosen = selected.filter((id) => remindable.some((f) => f.flat === id));
  const allChosen = remindable.length > 0 && chosen.length === remindable.length;
  const toggle = (flat: string) => setSelected((s) => (s.includes(flat) ? s.filter((x) => x !== flat) : [...s, flat]));
  const sendSelected = () => {
    duesAction(chosen, "reminder");
    setSelected([]);
  };

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All overdue" },
    ...BUCKETS.map((b) => ({ id: b.id as Filter, label: b.label })),
    { id: "tenanted", label: "Tenanted" },
    { id: "disputed", label: "Disputed" },
  ];

  return (
    <>
      <PageTitle
        eyebrow={`Collections · ${society.fy}`}
        title="Dues and ageing"
        sub="Who owes what, for how long, and what has been done about it."
        action={
          <>
            <Button variant="secondary" icon={Download} onClick={() => exportCsv(rows, duesActions)}>Export list (CSV)</Button>
            <Button icon={Send} disabled={!chosen.length} onClick={sendSelected}>
              {chosen.length ? `Send ${chosen.length} reminder${chosen.length === 1 ? "" : "s"}` : "Send reminders"}
            </Button>
          </>
        }
      />
      <CollectionsTabs />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Card className="col-span-2 p-4 sm:p-5 lg:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Total outstanding</p>
          <Money value={dues.total} className="mt-1 block font-serif text-[28px] leading-9" />
          <p className="num text-xs text-muted">{dues.overdue.length} of {society.flats} flats owe</p>
          <div className="mt-3 flex justify-between text-xs"><span>Collected this cycle</span><span className="num font-semibold">{percent(dues.collected, dues.collected + dues.total)}%</span></div>
        </Card>
        {dues.buckets.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-pressed={filter === b.id}
            onClick={() => setFilter(filter === b.id ? "all" : b.id)}
            className={cx(
              "rounded-lg border bg-white p-4 text-left transition-colors sm:p-5",
              filter === b.id ? "border-forest ring-1 ring-forest" : "border-mist hover:bg-panel",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{b.label}</p>
              <BucketChip bucket={b.id}>{b.stage}</BucketChip>
            </div>
            <Money value={b.amount} className={cx("mt-1 block font-serif text-2xl", b.id === "90+" && "text-brick")} />
            <p className="num text-xs text-muted">{b.flats} {b.flats === 1 ? "flat" : "flats"}</p>
          </button>
        ))}
      </div>

      <Card className="mt-6">
        <div className="flex flex-col gap-3 border-b border-mist p-4 sm:p-5">
          <label className="relative block max-w-md">
            <span className="sr-only">Search overdue flats</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search by flat or name" className="h-10 w-full rounded-lg border border-mist bg-ivory pl-10 pr-3 text-sm focus:border-forest focus:outline-none" />
          </label>
          <div role="group" aria-label="Filter overdue flats" className="flex flex-wrap gap-1.5">
            {filters.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={cx("num rounded-full border px-3 py-1.5 text-xs font-semibold", filter === f.id ? "border-forest bg-forest text-white" : "border-mist bg-white hover:bg-panel")}>
                {f.label} ({counts[f.id]})
              </button>
            ))}
          </div>
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-sm">
            <thead className="bg-panel text-left text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input type="checkbox" aria-label="Select all flats that can get a reminder" checked={allChosen} disabled={!remindable.length} onChange={() => setSelected(allChosen ? [] : remindable.map((f) => f.flat))} className="size-4 accent-forest" />
                </th>
                <th className="px-3 py-3">Flat</th>
                <th className="px-3 py-3">Resident</th>
                <th className="px-3 py-3 text-right">Outstanding</th>
                <th className="px-3 py-3">Oldest unpaid bill</th>
                <th className="px-3 py-3">Last contact</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {rows.map((f) => (
                <tr key={f.flat} className={f.bucket === "90+" ? "bg-brick-tint/40" : ""}>
                  <td className="px-4 py-3">
                    {canRemind(f) && !duesActions[f.flat] && (
                      <input type="checkbox" aria-label={`Select flat ${f.flat}`} checked={selected.includes(f.flat)} onChange={() => toggle(f.flat)} className="size-4 accent-forest" />
                    )}
                  </td>
                  <td className="px-3 py-3"><Link href={`/collections/dues/${f.flat}`} className="whitespace-nowrap font-serif text-lg text-forest hover:underline">{f.flat}</Link></td>
                  <td className="px-3 py-3">
                    <p className="font-semibold">{f.resident}</p>
                    <p className="num text-xs text-muted">{f.owner ? `Tenant · owner ${f.owner}` : "Owner"} · {f.phone}</p>
                    {f.disputed && <Chip tone="pending" icon={CircleAlert} className="mt-1">Disputed</Chip>}
                  </td>
                  <td className="px-3 py-3 text-right"><Money value={f.outstanding} className={cx("font-serif text-lg", f.bucket === "90+" && "text-brick")} /></td>
                  <td className="px-3 py-3">
                    <div className="flex flex-col items-start gap-1">
                      <BucketChip bucket={f.bucket} />
                      <span className="num text-xs text-muted">Due {f.oldestDue && formatDate(f.oldestDue)} · {f.daysOverdue} days</span>
                    </div>
                  </td>
                  <td className="px-3 py-3"><LastContact f={f} action={duesActions[f.flat]} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/collections/dues/${f.flat}`} className="rounded-lg px-2 py-1.5 text-[13px] font-semibold text-forest hover:bg-panel">Ledger</Link>
                      <ActionButton f={f} action={duesActions[f.flat]} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile and tablet cards */}
        <ul className="divide-y divide-mist lg:hidden">
          {rows.map((f) => (
            <li key={f.flat} className={cx("p-4", f.bucket === "90+" && "bg-brick-tint/40")}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {canRemind(f) && !duesActions[f.flat] ? (
                    <input type="checkbox" aria-label={`Select flat ${f.flat}`} checked={selected.includes(f.flat)} onChange={() => toggle(f.flat)} className="mt-1.5 size-4 accent-forest" />
                  ) : <span className="w-4" />}
                  <div>
                    <Link href={`/collections/dues/${f.flat}`} className="font-serif text-lg text-forest">{f.flat}</Link>
                    <p className="text-sm font-semibold">{f.resident}</p>
                    <p className="num text-xs text-muted">{f.owner ? `Tenant · owner ${f.owner}` : "Owner"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Money value={f.outstanding} className={cx("font-serif text-xl", f.bucket === "90+" && "text-brick")} />
                  <p className="num text-xs text-muted">{f.daysOverdue} days</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 pl-7">
                <BucketChip bucket={f.bucket} />
                {f.disputed && <Chip tone="pending" icon={CircleAlert}>Disputed</Chip>}
              </div>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-3 pl-7">
                <LastContact f={f} action={duesActions[f.flat]} />
                <div className="flex items-center gap-2">
                  <Link href={`/collections/dues/${f.flat}`} className="rounded-lg px-2 py-1.5 text-[13px] font-semibold text-forest">Ledger</Link>
                  <ActionButton f={f} action={duesActions[f.flat]} />
                </div>
              </div>
            </li>
          ))}
        </ul>

        {!rows.length && <p className="p-6 text-sm text-muted">No overdue flat matches this filter.</p>}
        <div className="flex flex-wrap justify-between gap-2 border-t border-mist px-4 py-3 text-sm sm:px-5">
          <span className="num text-muted">Showing {rows.length} of {dues.overdue.length} overdue flats</span>
          <span className="num font-semibold">{formatINR(rows.reduce((a, f) => a + f.outstanding, 0) as FlatDues["outstanding"])}</span>
        </div>
      </Card>

      <Card className="mt-6 p-5 sm:p-6">
        <h2 className="font-serif text-xl">How dues are aged and followed up</h2>
        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
          <div><dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Ageing</dt><dd className="mt-1">Each flat sits in the bucket of its oldest unpaid bill, counted from that bill&apos;s due date. Payments settle the oldest bill first.</dd></div>
          <div><dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Follow-up</dt><dd className="mt-1">Reminders up to 60 days. A formal notice, signed by the Secretary, from 61 days. Escalation to the Secretary after 90 days.</dd></div>
          <div><dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Late fee</dt><dd className="mt-1">{billingFormula.lateFeeAnnualPct}% a year after the {billingFormula.graceDays}-day grace period, charged on the next bill.</dd></div>
        </dl>
        <div className="mt-4"><PrototypeNote>this follow-up policy is sample data; confirm it against the society&apos;s bye-laws. Nothing is sent to residents from the prototype.</PrototypeNote></div>
      </Card>
    </>
  );
}

export default function DuesPage() {
  return (
    <Suspense>
      <DuesScreen />
    </Suspense>
  );
}
