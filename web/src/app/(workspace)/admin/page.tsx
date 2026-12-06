"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, EyeOff, MousePointerClick, ShieldAlert, Users, X } from "lucide-react";
import { Card, CardHeader, Chip, PageTitle, ProgressBar, Stat, cx } from "@/components/ui";
import { featureUsers, isAdmin, KNOWN_ROUTES, overview, PERIODS, plural, routeName, topActions, topPages, type ActionRow, type FeatureUser, type Overview, type PageRow, type Period } from "@/lib/admin";
import { useAuth } from "@/lib/auth";

type Selected = { kind: "page" | "click"; route: string; label: string | null; title: string };

function when(iso: string) {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}, ${d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase()}`;
}
const n = (v: number) => Number(v).toLocaleString("en-IN");

export default function AdminPage() {
  const { enabled } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [period, setPeriod] = useState<Period>("30d");
  const [data, setData] = useState<{ o: Overview; pages: PageRow[]; actions: ActionRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);

  useEffect(() => {
    if (!enabled) return setAllowed(false);
    isAdmin().then(setAllowed).catch(() => setAllowed(false));
  }, [enabled]);

  const load = useCallback(async (p: Period) => {
    setError(null);
    try {
      const [o, pages, actions] = await Promise.all([overview(p), topPages(p), topActions(p)]);
      setData({ o, pages, actions });
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (allowed) load(period);
  }, [allowed, period, load]);

  const unused = useMemo(() => (data ? KNOWN_ROUTES.filter((r) => !data.pages.some((p) => p.route === r.route)) : []), [data]);
  const leastUsed = useMemo(() => (data ? [...data.pages].sort((a, b) => a.views - b.views).slice(0, 5) : []), [data]);

  if (allowed === null) return <p role="status" className="text-sm text-muted">Checking access…</p>;
  if (!allowed) {
    return (
      <>
        <PageTitle title="Product telemetry" />
        <Card className="flex items-start gap-3 p-6">
          <ShieldAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-brass-text" />
          <p className="text-sm">{enabled ? "This page is for Steward admins. Your account isn’t on the admin list." : "Telemetry needs accounts, which aren’t switched on in this copy of Steward."}</p>
        </Card>
      </>
    );
  }

  const maxViews = Math.max(1, ...(data?.pages.map((p) => p.views) ?? [1]));
  const maxClicks = Math.max(1, ...(data?.actions.map((a) => a.clicks) ?? [1]));

  return (
    <>
      <PageTitle eyebrow="Admin" title="Product telemetry" sub="What people open and click in Steward, and who. Select any row to see the people behind it." />

      <div role="tablist" aria-label="Period" className="mb-6 inline-flex flex-wrap rounded-lg border border-mist bg-white p-0.5">
        {PERIODS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={period === p.id} onClick={() => { setPeriod(p.id); setSelected(null); }} className={cx("min-h-9 rounded-md px-4 text-sm font-semibold", period === p.id ? "bg-forest text-white" : "text-muted hover:text-charcoal")}>
            {p.label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-6 rounded-md border border-brick/40 bg-white px-3 py-2 text-sm text-brick">{error}</p>}

      {!data ? (
        <p role="status" className="text-sm text-muted">Loading…</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <Card className="grid grid-cols-2 gap-5 p-5 sm:grid-cols-3 sm:p-6">
              <Stat label="Accounts" value={n(data.o.accounts)} sub={`${n(data.o.verified)} verified`} />
              <Stat label="Active people" value={n(data.o.active_users)} sub="used the product in this period" />
              <Stat label="Sign-ins" value={n(data.o.sign_ins)} />
              <Stat label="Page views" value={n(data.o.page_views)} />
              <Stat label="Clicks" value={n(data.o.clicks)} sub="cards, links and buttons" />
              <Stat label="Pages never opened" value={n(unused.length)} sub={`of ${KNOWN_ROUTES.length} pages`} tone={unused.length ? "brass" : undefined} />
            </Card>

            <Card>
              <CardHeader eyebrow="Most used first" title="Top pages" icon={Users} />
              {data.pages.length === 0 ? <Empty /> : (
                <ul className="divide-y divide-mist">
                  {data.pages.map((p) => (
                    <Row
                      key={p.route}
                      active={selected?.kind === "page" && selected.route === p.route}
                      onClick={() => setSelected({ kind: "page", route: p.route, label: null, title: routeName(p.route) })}
                      title={routeName(p.route)}
                      sub={`${p.route} · last ${when(p.last_at)}`}
                      value={plural(p.views, "view")}
                      people={p.users}
                      bar={(p.views / maxViews) * 100}
                    />
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader eyebrow="Cards, links and buttons" title="Top clicks" icon={MousePointerClick} />
              {data.actions.length === 0 ? <Empty /> : (
                <ul className="divide-y divide-mist">
                  {data.actions.map((a) => (
                    <Row
                      key={`${a.route}|${a.label}`}
                      active={selected?.kind === "click" && selected.route === a.route && selected.label === a.label}
                      onClick={() => setSelected({ kind: "click", route: a.route, label: a.label, title: `“${a.label}” on ${routeName(a.route)}` })}
                      title={a.label}
                      sub={`On ${routeName(a.route)} · last ${when(a.last_at)}`}
                      value={plural(a.clicks, "click")}
                      people={a.users}
                      bar={(a.clicks / maxClicks) * 100}
                    />
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader eyebrow="Candidates to improve or remove" title="Least used" icon={EyeOff} />
              <div className="grid grid-cols-1 gap-0 md:grid-cols-2 md:divide-x md:divide-mist">
                <div className="p-5 sm:p-6">
                  <p className="text-sm font-semibold">Never opened in this period</p>
                  {unused.length === 0 ? <p className="mt-2 text-sm text-muted">Every page was opened at least once.</p> : (
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {unused.map((r) => <li key={r.route} className="flex items-center gap-2"><Chip tone="pending">0 views</Chip>{r.name}</li>)}
                    </ul>
                  )}
                </div>
                <div className="border-t border-mist p-5 sm:p-6 md:border-t-0">
                  <p className="text-sm font-semibold">Fewest views among pages that were opened</p>
                  {leastUsed.length === 0 ? <p className="mt-2 text-sm text-muted">No page views yet.</p> : (
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {leastUsed.map((p) => <li key={p.route} className="flex justify-between gap-3"><span>{routeName(p.route)}</span><span className="num text-muted">{plural(p.views, "view")} · {plural(p.users, "person", "people")}</span></li>)}
                    </ul>
                  )}
                </div>
              </div>
            </Card>
            <p className="text-xs text-muted">Only signed-in, verified people are counted. Visits to this admin page aren’t counted. Labels are what the person saw on the card or button; nothing typed into a field is recorded.</p>
          </div>

          <div className="xl:sticky xl:top-24 xl:self-start">
            {selected ? <Drilldown key={`${selected.kind}|${selected.route}|${selected.label}|${period}`} sel={selected} period={period} onClose={() => setSelected(null)} /> : (
              <Card className="p-5 text-sm text-muted sm:p-6">Select a page or a click to see exactly which people used it, how often, and when.</Card>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Empty() {
  return <p className="p-5 text-sm text-muted sm:p-6">Nothing recorded in this period yet.</p>;
}

function Row({ title, sub, value, people, bar, onClick, active }: { title: string; sub: string; value: string; people: number; bar: number; onClick: () => void; active: boolean }) {
  return (
    <li>
      <button type="button" data-track="admin-row" onClick={onClick} aria-pressed={active} className={cx("block w-full px-5 py-3 text-left hover:bg-panel/50 sm:px-6", active && "bg-forest-tint")}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{title}</p>
            <p className="num truncate text-xs text-muted">{sub}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 text-right">
            <div>
              <p className="num text-sm font-semibold">{value}</p>
              <p className="num text-xs text-muted">{plural(people, "person", "people")}</p>
            </div>
            <ChevronRight aria-hidden className="size-4 text-muted" />
          </div>
        </div>
        <div className="mt-2"><ProgressBar value={bar} label={value} /></div>
      </button>
    </li>
  );
}

function Drilldown({ sel, period, onClose }: { sel: Selected; period: Period; onClose: () => void }) {
  const [rows, setRows] = useState<FeatureUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // On phones and tablets the list sits below everything else, so bring it into view.
  useEffect(() => {
    if (window.matchMedia("(max-width: 1279px)").matches) box.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  useEffect(() => {
    featureUsers(sel.kind, sel.route, sel.label, period).then(setRows).catch((e) => setError((e as Error).message));
  }, [sel, period]);

  return (
    <div ref={box} className="scroll-mt-24">
    <Card>
      <CardHeader
        eyebrow={sel.kind === "page" ? "Who opened this page" : "Who clicked this"}
        title={sel.title}
        action={<button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 hover:bg-panel"><X className="size-4" /></button>}
      />
      {error ? <p role="alert" className="p-5 text-sm text-brick">{error}</p> : rows === null ? <p className="p-5 text-sm text-muted">Loading…</p> : (
        <>
          <p className="border-b border-mist px-5 py-2 text-xs text-muted">{plural(rows.length, "person", "people")} · {plural(rows.reduce((s, r) => s + Number(r.uses), 0), "use")}</p>
          <ul className="max-h-[60vh] divide-y divide-mist overflow-y-auto">
            {rows.map((r) => (
              <li key={r.user_id} className="px-5 py-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.full_name ?? r.email ?? "Deleted account"}</p>
                    {r.email && <p className="truncate text-xs text-muted">{r.email}</p>}
                    <p className="truncate font-mono text-[11px] text-muted" title={r.user_id}>User id {r.user_id}</p>
                  </div>
                  <p className="num shrink-0 text-right font-semibold">{Number(r.uses).toLocaleString("en-IN")}<span className="block text-xs font-normal text-muted">uses</span></p>
                </div>
                <p className="num mt-1 text-xs text-muted">First {when(r.first_at)} · last {when(r.last_at)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
    </div>
  );
}
