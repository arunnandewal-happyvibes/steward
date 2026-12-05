"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { daysBetween, formatDate, formatINR, percent } from "@/lib/format";
import {
  savingsItems, savingsReview, savingsTotal, society, TODAY,
} from "@/lib/sample-data";
import { cycleDemand } from "@/lib/dues";
import { useDues, useFilings, useProto, useReconciliation } from "@/lib/store";
import { Avatar, Card, CardHeader, Chip, Money, ProgressBar, Stat, TextLink, cx } from "./ui";

export function SavingsHero({ compact }: { compact?: boolean }) {
  return (
    <Card className="border-l-4 border-l-brass p-5 sm:p-6">
      <div className="flex flex-col gap-2 border-b border-mist pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brass-text">Saved for {society.name.split(" ")[0]} this year · with evidence</p>
          <p className="mt-1 font-serif text-[28px] leading-9 sm:text-[32px] sm:leading-10">
            <span className="num text-brass-text">{formatINR(savingsTotal)}</span>
          </p>
          <p className="mt-1 text-xs text-muted">Reviewed by {savingsReview.reviewer} on {formatDate(savingsReview.date)}</p>
        </div>
        <TextLink href="/savings">View proof</TextLink>
      </div>
      <div className={cx("grid gap-5 pt-5", compact ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4")}>
        {savingsItems.map((s) => (
          <Stat key={s.id} label={s.label} value={formatINR(s.amount)} sub={s.status} />
        ))}
      </div>
    </Card>
  );
}

export function CollectionsCard() {
  const dues = useDues();
  const pct = percent(dues.collected, cycleDemand);
  return (
    <Card>
      <CardHeader title="November 2026 collections" action={<Chip tone="info">{pct}% collected</Chip>} />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p>
            <Money value={dues.collected} className="font-serif text-[28px]" />{" "}
            <span className="text-sm text-muted">of {formatINR(cycleDemand)} due</span>
          </p>
          <p className="num text-sm text-muted">{dues.flatsPaid} of {society.flats} flats paid</p>
        </div>
        <div className="mt-3"><ProgressBar value={pct} label="Collected this month" /></div>
        <div className="mt-6 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Dues by age</p>
          <Link href="/collections/dues" className="num text-xs font-semibold text-forest hover:text-forest-deep">{formatINR(dues.total)} outstanding →</Link>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {dues.buckets.map((a) => (
            <Link key={a.id} href={`/collections/dues?bucket=${a.id}`} className={cx("rounded-lg p-3 hover:ring-1 hover:ring-mist", a.id === "90+" ? "bg-brick-tint" : "bg-panel")}>
              <p className="text-xs text-muted">{a.label}</p>
              <Money value={a.amount} className={cx("font-semibold", a.id === "90+" ? "text-brick" : a.id === "61-90" ? "text-brass-text" : "")} />
              <p className="text-[11px] text-muted">
                {a.flats} {a.flats === 1 ? "flat" : "flats"}{a.flats > 0 && a.flats <= 2 ? ` (${a.names.join(", ")})` : ""}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </Card>
  );
}

const filingChip = (status: string, daysLeft: number) => {
  if (status === "filed") return <Chip tone="approved">Filed</Chip>;
  if (daysLeft < 0) return <Chip tone="overdue">Overdue</Chip>;
  if (status === "pending") return <Chip tone="pending">Needs sign-off</Chip>;
  if (status === "approved") return <Chip tone="info">Approved to pay</Chip>;
  return <Chip tone="draft">Draft</Chip>;
};

export function DeadlinesCard({ count = 5 }: { count?: number }) {
  const filings = useFilings();
  const upcoming = filings.filter((f) => f.status !== "filed").sort((a, b) => a.due.localeCompare(b.due)).slice(0, count);
  return (
    <Card>
      <CardHeader title={`Next ${upcoming.length} compliance deadlines`} action={<TextLink href="/compliance">Calendar</TextLink>} />
      <ul className="divide-y divide-mist">
        {upcoming.map((f) => {
          const left = daysBetween(TODAY, f.due);
          return (
            <li key={f.id} className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
              <div className="min-w-0">
                <Link href={`/compliance/filings/${f.id}`} className="font-medium hover:text-forest hover:underline">{f.name}</Link>
                <p className="num text-xs text-muted">
                  {formatDate(f.due)} · {left === 0 ? "due today" : `${left} days left`} · {f.owner}
                </p>
              </div>
              {filingChip(f.status, left)}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function ReconciliationCard() {
  const reconciliation = useReconciliation();
  const pct = percent(reconciliation.matched, reconciliation.total);
  const unmatched = reconciliation.pending.length;
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl font-medium">Bank reconciliation</h2>
        <span className="num font-serif text-xl">{pct}%</span>
      </div>
      <div className="mt-3"><ProgressBar value={pct} label="Bank entries matched" /></div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <p className="num text-muted">
          {reconciliation.matched} of {reconciliation.total} entries matched ·{" "}
          {unmatched > 0 ? (
            <span className="inline-flex items-center gap-1 font-semibold text-brass-text"><TriangleAlert aria-hidden className="size-3.5" />{unmatched} unmatched</span>
          ) : (
            <span className="font-semibold text-forest">all matched</span>
          )}
        </p>
        <TextLink href={unmatched > 0 ? "/collections/unmatched" : "/collections"}>{unmatched > 0 ? "Review unmatched" : "View reconciliation"}</TextLink>
      </div>
    </Card>
  );
}

export function ActivityCard({ limit = 4 }: { limit?: number }) {
  const { activity } = useProto();
  return (
    <Card>
      <CardHeader title="Recent activity" />
      <ul className="divide-y divide-mist">
        {activity.slice(0, limit).map((a, i) => (
          <li key={`${a.when}-${i}`} className="flex items-start gap-3 px-5 py-3.5 sm:px-6">
            <Avatar initials={a.who.replace("CA ", "").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()} tone={i === 0 && a.when.startsWith("Today, ") && !a.what.includes("vendor bills") ? "forest" : "mist"} />
            <div>
              <p className="text-sm"><span className="font-semibold">{a.who}</span> {a.what}</p>
              <p className="text-xs text-muted">{a.when}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function QuickLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="text-[13px] font-semibold text-forest hover:text-forest-deep">{children}</Link>;
}
