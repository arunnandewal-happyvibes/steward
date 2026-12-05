"use client";

import Link from "next/link";
import { ArrowRight, CircleCheck, Landmark, TriangleAlert, Upload } from "lucide-react";
import { CollectionsTabs } from "@/components/collections";
import { Button, Card, CardHeader, Chip, LinkButton, Money, PageTitle, PrototypeNote, ProgressBar } from "@/components/ui";
import { bankAccount, recentMatches } from "@/lib/bank";
import { formatDate, percent } from "@/lib/format";
import { people } from "@/lib/sample-data";
import { useDues, useReconciliation } from "@/lib/store";

export default function ReconciliationPage() {
  const rec = useReconciliation();
  const dues = useDues();
  const pct = percent(rec.matched, rec.total);
  const autoMatched = rec.total - rec.pending.length - rec.resolved.length;

  return (
    <>
      <PageTitle
        eyebrow={`Collections · ${bankAccount.name} ${bankAccount.masked}`}
        title="Collections and bank reconciliation"
        sub={`Bank credits matched to flats and ledger heads. Statement imported ${bankAccount.importedAt}.`}
        action={
          <>
            <Button variant="secondary" icon={Upload} disabled title="Waits on the bank integration decision">Upload statement</Button>
            {rec.pending.length > 0 && <LinkButton href="/collections/unmatched" icon={ArrowRight}>Review {rec.pending.length} unmatched</LinkButton>}
          </>
        }
      />
      <CollectionsTabs />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Matched</p>
          <p className="num mt-1 font-serif text-[32px] leading-10">{pct}% <span className="font-sans text-sm text-muted">{rec.matched} of {rec.total}</span></p>
          <div className="mt-3"><ProgressBar value={pct} label="Bank credits matched" /></div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Waiting to be assigned</p>
            {rec.pending.length > 0 ? <Chip tone="pending" icon={TriangleAlert}>Needs review</Chip> : <Chip tone="approved">Clear</Chip>}
          </div>
          <Money value={rec.pendingAmount} className="mt-1 block font-serif text-[32px] leading-10" />
          <p className="num text-xs text-muted">{rec.pending.length} {rec.pending.length === 1 ? "credit" : "credits"} the system could not match</p>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Dues outstanding</p>
          <Money value={dues.total} className="mt-1 block font-serif text-[32px] leading-10" />
          <Link href="/collections/dues" className="num text-xs font-semibold text-forest">{dues.overdue.length} flats · view dues and ageing →</Link>
        </Card>
        <Card className="p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Checked by</p>
          <p className="mt-2 font-serif text-xl">{people.accountant.name}, {people.accountant.role}</p>
          <p className="num text-xs text-muted">Reviewed the {autoMatched} automatic matches this cycle{rec.resolved.length ? `; ${rec.resolved.length} assigned by the committee` : ""}</p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Recent automatic matches" eyebrow={`Latest ${recentMatches.length} of ${autoMatched}`} icon={CircleCheck} />
          <ul className="divide-y divide-mist">
            {recentMatches.map((m) => (
              <li key={m.id} className="grid grid-cols-[1fr_auto] gap-3 px-5 py-3.5 sm:px-6">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Flat {m.flat} · {m.resident}</p>
                  <p className="num truncate text-xs text-muted">{formatDate(m.date)}, {m.time} · {m.mode} · {m.narration}</p>
                  <p className="mt-1 text-xs text-forest">{m.bill} · matched by {m.method.charAt(0).toLowerCase() + m.method.slice(1)}</p>
                </div>
                <div className="text-right">
                  <Money value={m.amount} className="font-semibold" />
                  <p className="mt-1"><Chip tone="approved">Matched</Chip></p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Unmatched credits" action={rec.pending.length ? <Link href="/collections/unmatched" className="text-[13px] font-semibold text-forest">Review all →</Link> : undefined} icon={TriangleAlert} />
            <ul className="divide-y divide-mist">
              {rec.pending.slice(0, 4).map((u) => (
                <li key={u.id} className="flex items-start justify-between gap-3 px-5 py-3.5 sm:px-6">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{u.suggestion.title}</p>
                    <p className="num truncate text-xs text-muted">{formatDate(u.date)} · {u.mode} · {u.narration}</p>
                  </div>
                  <Money value={u.amount} className="font-semibold" />
                </li>
              ))}
              {!rec.pending.length && <li className="px-5 py-4 text-sm text-forest sm:px-6">Every credit this cycle is assigned.</li>}
            </ul>
          </Card>

          {rec.resolved.length > 0 && (
            <Card>
              <CardHeader title="Assigned by the committee" eyebrow="This cycle" />
              <ul className="divide-y divide-mist">
                {rec.resolved.map((u) => (
                  <li key={u.id} className="flex items-start justify-between gap-3 px-5 py-3.5 sm:px-6">
                    <div>
                      <p className="text-sm font-semibold">{u.resolution.target.type === "flat" ? `Flat ${u.resolution.target.flat}` : u.resolution.target.head}</p>
                      <p className="text-xs text-muted">{u.resolution.by} · {u.resolution.at}</p>
                    </div>
                    <Money value={u.amount} className="font-semibold" />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Landmark aria-hidden className="mt-0.5 size-5 shrink-0 text-forest" />
              <div className="text-sm">
                <p className="font-semibold">How matching works</p>
                <p className="mt-1 text-muted">Credits are matched on the flat number in the payment note, the member&apos;s registered bank account, or the sender&apos;s name with the exact amount due. The Steward accountant reviews every automatic match the same day. Anything unclear waits here until a person confirms it.</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
      <div className="mt-4"><PrototypeNote>no bank is connected. The statement entries are sample data.</PrototypeNote></div>
    </>
  );
}
