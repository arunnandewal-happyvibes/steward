"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Lightbulb, MessageSquare, UserSearch } from "lucide-react";
import { CollectionsTabs } from "@/components/collections";
import { Button, Card, Chip, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { LEDGER_HEADS, type LedgerHead, type UnmatchedCredit } from "@/lib/bank";
import { daysBetween, formatDate, formatINR } from "@/lib/format";
import { people, TODAY } from "@/lib/sample-data";
import { useDues, useProto, useReconciliation } from "@/lib/store";

const selectClass = "h-10 w-full rounded-lg border border-mist bg-white px-3 text-sm focus:border-forest focus:outline-none";

function EntryCard({ u }: { u: UnmatchedCredit }) {
  const { resolve, followUp, followUps, role } = useProto();
  const dues = useDues();
  const [flat, setFlat] = useState("");
  const [head, setHead] = useState<LedgerHead | "">("");
  const canConfirm = role === "treasurer";
  const s = u.suggestion;
  const age = daysBetween(u.date, TODAY);
  const owing = dues.overdue.filter((f) => f.outstanding >= u.amount || s.type === "flat");
  const note = followUps[u.id];
  const flatLabel = (code: string) => {
    const f = dues.flats.find((x) => x.flat === code);
    return f ? `${code} · ${f.resident} · owes ${formatINR(f.outstanding)}` : code;
  };

  return (
    <Card as="article" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold">{u.mode}</span>
            <span className="num text-muted">Received {formatDate(u.date)}</span>
            {age > 1 ? <Chip tone="pending">{age} days waiting</Chip> : <Chip tone="info" icon={false}>New</Chip>}
          </div>
          <p className="num mt-2 break-all rounded-md bg-panel px-2.5 py-1.5 text-[13px] tracking-wide">{u.narration}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Amount</p>
          <Money value={u.amount} className="font-serif text-[28px] leading-9" />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
        <div className="rounded-lg border border-mist bg-ivory p-4">
          <div className="flex flex-wrap items-center gap-2">
            {s.type === "flat" || s.type === "head" ? <Lightbulb aria-hidden className="size-4 text-forest" /> : <UserSearch aria-hidden className="size-4 text-brass-text" />}
            <p className="font-semibold">{s.type === "flat" || s.type === "head" ? `Suggested: ${s.title}` : s.type === "choose" ? `Two possible flats: ${s.title}` : s.title}</p>
            {"confidence" in s && <Chip tone={s.confidence === "High" ? "approved" : "pending"} icon={false}>{s.confidence} confidence</Chip>}
            {(s.type === "choose" || s.type === "none") && <Chip tone="pending">Needs a person</Chip>}
          </div>
          <p className="mt-1.5 text-sm text-muted">{s.reason}</p>
          {s.type === "head" && s.note && <p className="mt-2 text-xs text-brass-text">{s.note}</p>}
          <p className="mt-2 text-xs text-muted">Proposed by {people.accountant.name} ({people.accountant.role}). Nothing is posted until the committee confirms.</p>
          {note && <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-forest"><MessageSquare aria-hidden className="size-3.5" />{note}</p>}
        </div>

        <div className="flex flex-col gap-2">
          {!canConfirm && <p className="text-xs text-brass-text">Only the Treasurer confirms bank matches. Switch role from the menu at top right.</p>}

          {s.type === "flat" && (
            <>
              <Button icon={CircleCheck} disabled={!canConfirm} onClick={() => resolve(u.id, { type: "flat", flat: s.flat })}>Confirm: assign to {s.flat}</Button>
              <label className="sr-only" htmlFor={`${u.id}-other`}>Assign to a different flat</label>
              <div className="flex gap-2">
                <select id={`${u.id}-other`} value={flat} onChange={(e) => setFlat(e.target.value)} className={selectClass}>
                  <option value="">A different flat…</option>
                  {owing.filter((f) => f.flat !== s.flat).map((f) => <option key={f.flat} value={f.flat}>{flatLabel(f.flat)}</option>)}
                </select>
                <Button variant="secondary" disabled={!canConfirm || !flat} onClick={() => resolve(u.id, { type: "flat", flat })}>Assign</Button>
              </div>
            </>
          )}

          {s.type === "head" && (
            <>
              <Button icon={CircleCheck} disabled={!canConfirm} onClick={() => resolve(u.id, { type: "head", head: s.head })}>Confirm: {s.head}</Button>
              <HeadPicker id={u.id} value={head} onChange={setHead} exclude={s.head} />
              <Button variant="secondary" disabled={!canConfirm || !head} onClick={() => head && resolve(u.id, { type: "head", head })}>Record under the chosen head</Button>
            </>
          )}

          {s.type === "choose" && (
            <>
              <fieldset className="space-y-1.5">
                <legend className="mb-1 text-xs font-semibold">Which flat paid?</legend>
                {s.flats.map((code) => (
                  <label key={code} className={cx("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm", flat === code ? "border-forest bg-forest-tint" : "border-mist bg-white")}>
                    <input type="radio" name={`${u.id}-flat`} value={code} checked={flat === code} onChange={() => setFlat(code)} className="accent-forest" />
                    <span className="num">{flatLabel(code)}</span>
                  </label>
                ))}
              </fieldset>
              <Button icon={CircleCheck} disabled={!canConfirm || !flat} onClick={() => resolve(u.id, { type: "flat", flat })}>{flat ? `Confirm: assign to ${flat}` : "Choose a flat to confirm"}</Button>
              <Button variant="secondary" icon={MessageSquare} disabled={!!note} onClick={() => followUp(u.id, `Asked both residents to confirm the ${formatINR(u.amount)} NEFT`)}>Ask both residents</Button>
            </>
          )}

          {s.type === "none" && (
            <>
              <Button variant="secondary" icon={UserSearch} disabled={!!note} onClick={() => followUp(u.id, `Asked ${people.manager.name} to check the clubhouse receipt register`)}>Ask {people.manager.name} to check the register</Button>
              <HeadPicker id={u.id} value={head} onChange={setHead} />
              <Button disabled={!canConfirm || !head} onClick={() => head && resolve(u.id, { type: "head", head })}>Record under the chosen head</Button>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function HeadPicker({ id, value, onChange, exclude }: { id: string; value: string; onChange: (h: LedgerHead | "") => void; exclude?: LedgerHead }) {
  return (
    <>
      <label className="sr-only" htmlFor={`${id}-head`}>Ledger head</label>
      <select id={`${id}-head`} value={value} onChange={(e) => onChange(e.target.value as LedgerHead | "")} className={selectClass}>
        <option value="">{exclude ? "A different ledger head…" : "Choose a ledger head…"}</option>
        {LEDGER_HEADS.filter((h) => h !== exclude).map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
    </>
  );
}

export default function UnmatchedPage() {
  const rec = useReconciliation();
  const suggested = rec.pending.filter((u) => u.suggestion.type === "flat" || u.suggestion.type === "head").length;
  const needPerson = rec.pending.length - suggested;

  return (
    <>
      <PageTitle
        eyebrow="Collections · bank reconciliation"
        title="Unmatched bank credits"
        sub={rec.pending.length ? `${rec.pending.length} credits waiting to be assigned to a flat or a ledger head.` : "Every credit this cycle is assigned."}
      />
      <CollectionsTabs />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Card className="col-span-2 p-5 sm:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Waiting to be assigned</p>
          <Money value={rec.pendingAmount} className="mt-1 block font-serif text-[32px] leading-10" />
          <p className="num text-xs text-muted">{rec.pending.length} credits</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">With a suggestion</p>
          <p className="num mt-1 font-serif text-[32px] leading-10">{suggested}</p>
          <p className="hidden text-xs text-muted sm:block">Confirm with one tap after checking the reason</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Need a person to decide</p>
          <p className="num mt-1 font-serif text-[32px] leading-10">{needPerson}</p>
          <p className="hidden text-xs text-muted sm:block">Ambiguous sender or a cash deposit</p>
        </Card>
      </div>

      <div className="mt-6 space-y-4">
        {rec.pending.map((u) => <EntryCard key={u.id} u={u} />)}
        {!rec.pending.length && (
          <Card className="p-6 text-center">
            <CircleCheck aria-hidden className="mx-auto size-8 text-forest" />
            <p className="mt-2 font-serif text-xl">All credits assigned</p>
            <Link href="/collections/dues" className="mt-2 inline-block text-sm font-semibold text-forest">See how dues changed →</Link>
          </Card>
        )}
      </div>

      {rec.resolved.length > 0 && (
        <Card className="mt-6">
          <div className="border-b border-mist px-5 py-4 sm:px-6"><h2 className="font-serif text-xl">Assigned this cycle</h2></div>
          <ul className="divide-y divide-mist">
            {rec.resolved.map((u) => (
              <li key={u.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 sm:px-6">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <Chip tone="approved">Assigned</Chip>
                    {u.resolution.target.type === "flat" ? <Link href={`/collections/dues/${u.resolution.target.flat}`} className="text-forest hover:underline">Flat {u.resolution.target.flat}</Link> : u.resolution.target.head}
                  </p>
                  <p className="num mt-1 text-xs text-muted">{u.narration} · {u.resolution.by}, {u.resolution.at}</p>
                  {u.resolution.target.type === "flat" && <p className="mt-0.5 text-xs text-forest">Receipt added to the flat ledger</p>}
                </div>
                <Money value={u.amount} className="font-semibold" />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-4"><PrototypeNote>suggestions and bank entries are sample data. In the product every confirmation is recorded in the audit trail and the resident gets a receipt.</PrototypeNote></div>
    </>
  );
}
