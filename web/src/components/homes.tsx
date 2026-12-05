"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays, CircleCheck, FileText, FolderLock, Headset, ListChecks, Megaphone, PenLine, ShieldCheck, TriangleAlert, Users,
} from "lucide-react";
import { dayMonth, formatDate, formatINR, percent } from "@/lib/format";
import {
  agmPackReadiness, circulations, handover, helpdesk, meetings, people, registers,
  savingsItems, savingsTotal, society, stewardTeam, TODAY,
} from "@/lib/sample-data";
import { useApprovals, useDues, useFilings, useProto, useReconciliation, type ApprovalView } from "@/lib/store";
import { cycleDemand } from "@/lib/dues";
import { ApprovalAction, approverStatus, PendingApprovalsCard, StepUpModal } from "./approvals";
import { ActivityCard, CollectionsCard, DeadlinesCard, ReconciliationCard, SavingsHero } from "./home-blocks";
import { Avatar, Button, Card, CardHeader, Chip, LinkButton, Money, PageTitle, ProgressBar, TextLink, cx } from "./ui";

export function TreasurerHome() {
  const { waitingOnMe } = useApprovals();
  return (
    <>
      <PageTitle
        title="Treasurer home"
        sub={`${society.name}, ${society.city} · ${society.flats} flats · ${society.fy}`}
        action={<LinkButton href="/approvals" icon={ListChecks}>Review {waitingOnMe.length} pending approvals</LinkButton>}
      />
      <div className="flex flex-col gap-6">
        <SavingsHero />
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-7">
            <PendingApprovalsCard limit={3} />
            <CollectionsCard />
          </div>
          <div className="flex flex-col gap-6 lg:col-span-5">
            <DeadlinesCard />
            <ReconciliationCard />
            <ActivityCard />
          </div>
        </div>
      </div>
    </>
  );
}

/** Cumulative savings by month, drawn from the dated evidence records. Flat line, no gradient. */
function SavingsTrend() {
  const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthIndex = (iso: string) => Number(iso.slice(5, 7)) - 4;
  let running = 0;
  const points = months.map((_, i) => {
    running += savingsItems.filter((s) => monthIndex(s.date) === i).reduce((a, s) => a + s.amount, 0);
    return running;
  });
  const max = points[points.length - 1] || 1;
  const xy = points.map((v, i) => [8 + (i * 304) / (months.length - 1), 64 - (v / max) * 52] as const);
  return (
    <figure>
      <svg viewBox="0 0 320 72" className="h-20 w-full" role="img" aria-label={`Cumulative savings from April to December, reaching ${formatINR(savingsTotal)}`}>
        <line x1="8" x2="312" y1="64" y2="64" stroke="var(--color-mist)" />
        <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--color-brass)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {xy.map(([x, y], i) => points[i] !== (points[i - 1] ?? 0) && <circle key={i} cx={x} cy={y} r="3.5" fill="var(--color-brass)" />)}
      </svg>
      <figcaption className="flex justify-between text-[11px] text-muted"><span>Apr</span><span>Dec</span></figcaption>
    </figure>
  );
}

export function PresidentHome() {
  const { pending } = useApprovals();
  const collections = useDues();
  const reconciliation = useReconciliation();
  const [stepUp, setStepUp] = useState<ApprovalView | null>(null);
  const decisions = pending.filter((a) => a.stepUp).sort((a, b) => a.due.localeCompare(b.due));
  const filings = useFilings();
  const overdueFilings = filings.filter((f) => f.status !== "filed" && f.due < TODAY).length;

  return (
    <>
      <PageTitle
        eyebrow={`Executive briefing · ${people.president.name}, President`}
        title="President home"
        sub={`${society.name} · ${society.fy}`}
        action={<LinkButton href="/savings" variant="secondary" icon={FileText}>AGM savings pack</LinkButton>}
      />
      <div className="flex flex-col gap-6">
        <Card className="p-5 sm:p-6">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Chip tone="pending" icon={ShieldCheck}>Savings with evidence</Chip>
              <p className="mt-3 text-sm text-muted">Saved for {society.name.split(" ")[0]} this year</p>
              <p className="num font-serif text-[40px] leading-[48px] text-brass-text">{formatINR(savingsTotal)}</p>
              <p className="mt-2 max-w-xl text-[13px] text-muted">
                Late-filing penalties, TDS interest and late-return fees avoided, a duplicate vendor payment caught and an electricity tariff corrected. Each item links to its evidence.
              </p>
              <TextLink href="/savings" className="mt-3">View proof and audit trail</TextLink>
            </div>
            <div className="rounded-lg bg-panel p-4 lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Cumulative savings, Apr to Dec</p>
              <SavingsTrend />
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {savingsItems.map((s) => (
                  <div key={s.id}>
                    <p className="text-[11px] text-muted">{s.shortLabel}</p>
                    <Money value={s.amount} className="font-semibold" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardHeader eyebrow="Society health" title={`${percent(collections.collected, cycleDemand)}% collected`} />
            <div className="space-y-4 p-5 sm:p-6">
              <p className="num text-sm text-muted">{collections.flatsPaid} of {society.flats} flats paid this month</p>
              <div>
                <div className="mb-1.5 flex justify-between text-[13px]"><span>Bank reconciliation</span><span className="num font-semibold">{percent(reconciliation.matched, reconciliation.total)}%</span></div>
                <ProgressBar value={percent(reconciliation.matched, reconciliation.total)} label="Bank reconciliation" />
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span>Statutory filings</span>
                {overdueFilings ? <Chip tone="overdue">{overdueFilings} overdue</Chip> : <Chip tone="info" icon={CircleCheck}>0 overdue · all on time</Chip>}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader eyebrow="Decisions pending" title="Awaiting your sign-off" action={<Chip tone="pending">{decisions.filter((d) => !d.approvedByMe).length + 1} items</Chip>} />
            <ul className="divide-y divide-mist">
              {decisions.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                  <div className="min-w-0">
                    <p className="font-medium">{a.item}</p>
                    <p className="text-xs text-muted"><Money value={a.amount} /> · {approverStatus(a)}</p>
                  </div>
                  <ApprovalAction a={a} onStepUp={setStepUp} compact />
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                <div>
                  <p className="font-medium">AGM notice and agenda draft</p>
                  <p className="text-xs text-muted">Drafted by Secretary Rahul · AGM 24 Jan 2027</p>
                </div>
                <LinkButton href="/agm" variant="secondary" className="min-h-9 px-3 text-[13px]">Review</LinkButton>
              </li>
            </ul>
          </Card>

          <Card>
            <CardHeader eyebrow="Helpdesk" title={`${helpdesk.withinSla}% within SLA`} action={<Chip tone="overdue">1 breached</Chip>} />
            <div className="space-y-4 p-5 sm:p-6">
              <p className="num text-sm text-muted">Target {helpdesk.slaTarget}% · {helpdesk.open} open tickets · first response {helpdesk.firstResponseMins} min</p>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-brick-tint px-3 py-2.5 text-[13px] text-brick">
                <span className="flex items-center gap-2"><TriangleAlert aria-hidden className="size-4" />{helpdesk.breached.title}, {helpdesk.breached.overBy}</span>
                <Link href="/helpdesk" className="font-semibold">Escalate</Link>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader eyebrow="Governance calendar" title="Upcoming meetings" icon={CalendarDays} />
            <ul className="space-y-3 p-5 sm:p-6">
              {meetings.map((m) => {
                const d = dayMonth(m.date);
                return (
                  <li key={m.id} className="flex items-center gap-4 rounded-lg bg-panel p-3">
                    <div className={cx("flex size-12 shrink-0 flex-col items-center justify-center rounded-lg text-center", m.key ? "bg-brass-tint text-brass-text" : "bg-forest text-white")}>
                      <span className="text-[10px] font-semibold">{d.month}</span>
                      <span className="num font-serif text-lg leading-5">{d.day}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{m.title}</p>
                      <p className="text-xs text-muted">{formatDate(m.date)}, {m.time} · {m.place}</p>
                    </div>
                    <Chip tone={m.key ? "draft" : "info"} icon={false}>{m.status}</Chip>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <CardHeader eyebrow="Operations" title="Steward team" icon={Users} />
            <ul className="space-y-3 p-5 sm:p-6">
              {stewardTeam.map((p) => (
                <li key={p.name} className="flex items-center gap-3 rounded-lg bg-panel p-3">
                  <Avatar initials={p.initials} tone="forest" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted">{p.role} · {p.focus}</p>
                  </div>
                  <span className="text-xs font-semibold text-forest">Active {p.active}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <StepUpModal approval={stepUp} onClose={() => setStepUp(null)} />
    </>
  );
}

export function SecretaryHome() {
  const [drafted, setDrafted] = useState(false);
  return (
    <>
      <PageTitle
        eyebrow={`Governance and operations · ${people.secretary.name}, Secretary`}
        title="Secretary home"
        sub={`${society.name} · ${society.fy}`}
        action={<Button variant="secondary" icon={PenLine} onClick={() => setDrafted(true)}>{drafted ? "Draft notice started" : "Draft notice"}</Button>}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Financial stewardship</p>
              <p className="mt-1 text-sm text-muted">Saved for {society.name.split(" ")[0]} this year, with evidence</p>
              <p className="num font-serif text-[32px] leading-10 text-brass-text">{formatINR(savingsTotal)}</p>
            </div>
            <TextLink href="/savings">View proof</TextLink>
          </div>
        </Card>

        <Card>
          <CardHeader title="Meetings and notices" icon={Megaphone} action={<Chip tone="info" icon={false}>Q3 scheduled</Chip>} />
          <div className="space-y-5 p-5 sm:p-6">
            <div className="rounded-lg bg-panel p-3">
              <div className="flex justify-between gap-3"><p className="font-medium">{meetings[0].title}</p><span className="text-xs text-muted">{meetings[0].place}</span></div>
              <p className="num text-xs text-muted">{formatDate(meetings[0].date)} · 6:30 PM</p>
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-[13px]"><span>AGM pack readiness</span><span className="num font-semibold text-forest">{agmPackReadiness}% complete</span></div>
              <ProgressBar value={agmPackReadiness} label="AGM pack readiness" />
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Recent circulations</p>
              <ul className="divide-y divide-mist">
                {circulations.map((c) => (
                  <li key={c.title} className="py-2.5 text-sm">{c.title}<span className="block text-xs text-muted">Circulated {formatDate(c.date)}</span></li>
                ))}
              </ul>
            </div>
            <TextLink href="/agm">Manage notices</TextLink>
          </div>
        </Card>

        <Card>
          <CardHeader title="Helpdesk and operations" icon={Headset} action={<Chip tone="info" icon={false}>{helpdesk.withinSla}% SLA</Chip>} />
          <div className="space-y-5 p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-panel p-3">
                <p className="text-xs text-muted">Open tickets</p>
                <p className="num font-serif text-2xl">{helpdesk.open} <span className="font-sans text-xs text-brick">({helpdesk.highPriority} high priority)</span></p>
              </div>
              <div className="rounded-lg bg-panel p-3">
                <p className="text-xs text-muted">Within SLA</p>
                <p className="num font-serif text-2xl">{helpdesk.withinSla}% <span className="font-sans text-xs text-muted">target {helpdesk.slaTarget}%</span></p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Top categories</p>
              <div className="flex flex-wrap gap-2">
                {helpdesk.categories.map((c) => (
                  <span key={c.name} className="num rounded-lg border border-mist px-2.5 py-1 text-[13px]">{c.name} <span className="font-semibold">{c.count}</span></span>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-muted">On-site manager: {people.manager.name}</span>
              <TextLink href="/helpdesk">Open helpdesk</TextLink>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Statutory registers and vault" icon={FolderLock} action={<Chip tone="info" icon={CircleCheck}>Up to date</Chip>} />
          <ul className="divide-y divide-mist">
            {registers.map((r) => (
              <li key={r.name} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.detail}</p></div>
                <Chip tone={r.status === "Current" ? "info" : "draft"} icon={false}>{r.status}</Chip>
              </li>
            ))}
          </ul>
          <div className="border-t border-mist px-5 py-3 text-right sm:px-6"><TextLink href="/vault">Open vault</TextLink></div>
        </Card>

        <Card>
          <CardHeader title="Committee handover readiness" icon={ListChecks} action={<Chip tone="pending">{handover.total - handover.done} pending</Chip>} />
          <div className="space-y-4 p-5 sm:p-6">
            <div>
              <div className="mb-1.5 flex justify-between text-[13px]">
                <span className="num">{handover.done} of {handover.total} items complete · target {handover.target}</span>
                <span className="num font-semibold text-forest">{percent(handover.done, handover.total)}% ready</span>
              </div>
              <ProgressBar value={percent(handover.done, handover.total)} label="Handover readiness" />
            </div>
            <ul className="space-y-2">
              {handover.pending.map((h) => (
                <li key={h.title} className="flex items-start gap-3 rounded-lg bg-panel p-3">
                  <input type="checkbox" aria-label={h.title} className="mt-1 size-[18px] accent-forest" />
                  <div><p className="text-sm font-medium">{h.title}</p><p className="num text-xs text-muted">{h.owner} · due {formatDate(h.due)}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </>
  );
}

export function RoleHome() {
  const { role } = useProto();
  if (role === "president") return <PresidentHome />;
  if (role === "secretary") return <SecretaryHome />;
  return <TreasurerHome />;
}
