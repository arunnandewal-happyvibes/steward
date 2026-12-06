"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, Ellipsis, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
import { people, society, type Role } from "@/lib/sample-data";
import { useApprovals, useProto } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { AUTH_ENABLED } from "@/lib/supabase";
import { isAdmin } from "@/lib/admin";
import { cx } from "./ui";
import { asset } from "@/lib/site";

export { NAV } from "./nav";
import { NAV } from "./nav";

const MOBILE_TABS = ["/home", "/approvals", "/billing", "/vault"];

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(href + "/");
}

function Badge({ count, className }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span aria-label={`${count} waiting`} className={cx("num inline-flex min-w-5 items-center justify-center rounded-full bg-brass-tint px-1.5 text-[11px] font-semibold text-brass-text", className)}>
      {count}
    </span>
  );
}

function Sidebar() {
  const isActive = useActive();
  const { waitingOnMe } = useApprovals();
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-forest text-white lg:flex">
      <Link href="/home" className="flex items-center gap-3 px-6 py-6">
        <img src={asset("/logo-mark.svg")} alt="" className="size-9 rounded-lg ring-1 ring-white/20" />
        <span className="font-serif text-[22px] font-medium tracking-tight">Steward</span>
      </Link>
      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
        {NAV.map(({ href, label, icon: Icon, badge }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                active ? "bg-forest-deep font-semibold text-white" : "text-white/75 hover:bg-forest-deep hover:text-white",
              )}
            >
              <Icon aria-hidden className="size-[18px]" />
              <span className="flex-1">{label}</span>
              {badge === "approvals" && <Badge count={waitingOnMe.length} />}
            </Link>
          );
        })}
      </nav>
      <p className="border-t border-white/10 px-6 py-4 text-[11px] leading-4 text-white/60">{AUTH_ENABLED ? "Early access with a fictional society’s sample data. Your account and how you use Steward are recorded. " : "Early access with sample data. Nothing here is sent anywhere. "}<Link href="/policy" className="underline hover:text-white">Terms and privacy</Link></p>
    </aside>
  );
}

function RoleMenu() {
  const { role, setRole, reset } = useProto();
  const [open, setOpen] = useState(false);
  const auth = useAuth();
  const router = useRouter();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (auth.enabled && auth.profile) isAdmin().then(setAdmin).catch(() => setAdmin(false));
  }, [auth.enabled, auth.profile]);
  const ref = useRef<HTMLDivElement>(null);
  const me = people[role];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-lg p-1 hover:bg-panel">
        <span className="hidden text-right sm:block">
          <span className="block text-sm font-semibold leading-5">{me.name}</span>
          <span className="inline-block rounded bg-brass-tint px-1.5 text-[11px] font-semibold text-brass-text">{me.role}</span>
        </span>
        <span className="flex size-9 items-center justify-center rounded-full bg-forest text-xs font-semibold text-white">{me.initials}</span>
        <ChevronDown aria-hidden className="hidden size-4 text-muted sm:block" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-lg border border-mist bg-white p-2">
          <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Prototype: view as</p>
          {(["treasurer", "president", "secretary"] as Role[]).map((r) => (
            <button
              key={r}
              role="menuitemradio"
              aria-checked={r === role}
              type="button"
              onClick={() => {
                setRole(r);
                setOpen(false);
              }}
              className={cx("flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-panel", r === role && "font-semibold text-forest")}
            >
              <span>
                {people[r].name} <span className="text-muted">· {people[r].role}</span>
              </span>
              {r === role && <span aria-hidden>✓</span>}
            </button>
          ))}
          <div className="my-1 border-t border-mist" />
          <button type="button" role="menuitem" onClick={() => { reset(); setOpen(false); }} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-muted hover:bg-panel">
            <RotateCcw aria-hidden className="size-4" /> Reset sample data
          </button>
          <Link href="/policy" role="menuitem" className="block rounded-md px-2 py-2 text-sm text-muted hover:bg-panel">Terms and privacy</Link>
          {auth.enabled && auth.profile ? (
            <>
              <div className="my-1 border-t border-mist" />
              <p className="truncate px-2 pt-1 text-xs text-muted">Signed in as {auth.profile.email}</p>
              <Link href="/account" role="menuitem" className="block rounded-md px-2 py-2 text-sm text-muted hover:bg-panel">Your account</Link>
              {admin && <Link href="/admin" role="menuitem" className="block rounded-md px-2 py-2 text-sm text-muted hover:bg-panel">Admin: product telemetry</Link>}
              <button type="button" role="menuitem" onClick={async () => { await auth.signOut(); setOpen(false); router.replace("/sign-in"); }} className="block w-full rounded-md px-2 py-2 text-left text-sm text-muted hover:bg-panel">Sign out</button>
            </>
          ) : (
            <Link href="/sign-in" role="menuitem" className="block rounded-md px-2 py-2 text-sm text-muted hover:bg-panel">Back to sign-in</Link>
          )}
        </div>
      )}
    </div>
  );
}

function Header() {
  const { role } = useProto();
  return (
    <header className="sticky top-0 z-30 border-b border-mist bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <img src={asset("/logo-mark.svg")} alt="Steward" className="size-9 rounded-lg lg:hidden" />
        <div className="min-w-0 flex-1 lg:flex-none">
          <button type="button" className="flex max-w-full items-center gap-1 text-left" title="Switch society (one society in the prototype)">
            <span className="truncate font-semibold">
              {society.name}
              <span className="hidden sm:inline">, {society.city}</span>
            </span>
            <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
          </button>
          <p className="truncate text-[11px] text-muted">
            <span className="lg:hidden">{people[role].role} · </span>
            {society.flats} flats · {society.fy}
          </p>
        </div>
        <label className="relative mx-auto hidden max-w-md flex-1 lg:block">
          <span className="sr-only">Search</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" placeholder="Search flats, vendors, filings or documents" className="h-10 w-full rounded-lg border border-mist bg-ivory pl-10 pr-3 text-[13px] placeholder:text-muted focus:border-forest focus:outline-none" />
        </label>
        <span className="hidden items-center gap-1.5 rounded-full bg-forest-tint px-2.5 py-1 text-[11px] font-semibold text-forest-deep xl:flex">
          <ShieldCheck aria-hidden className="size-3.5" /> Trusted device
        </span>
        <button type="button" aria-label="Notifications" className="relative rounded-lg p-2 text-muted hover:bg-panel hover:text-charcoal">
          <Bell aria-hidden className="size-5" />
          <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-brass" />
        </button>
        <RoleMenu />
      </div>
    </header>
  );
}

function BottomNav() {
  const isActive = useActive();
  const { waitingOnMe } = useApprovals();
  const [moreOpen, setMoreOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setMoreOpen(false), [pathname]);
  const tabs = NAV.filter((n) => MOBILE_TABS.includes(n.href));
  const moreActive = !tabs.some((t) => isActive(t.href));

  return (
    <>
      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-charcoal/40 lg:hidden" onClick={() => setMoreOpen(false)}>
          <div role="dialog" aria-label="More sections" className="absolute inset-x-0 bottom-[var(--nav-h)] rounded-t-2xl border-t border-mist bg-white p-4 pb-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="font-serif text-lg">All sections</p>
              <button type="button" aria-label="Close" onClick={() => setMoreOpen(false)} className="rounded-lg p-2 hover:bg-panel"><X className="size-5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NAV.filter((n) => !MOBILE_TABS.includes(n.href)).map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={cx("flex flex-col items-center gap-1.5 rounded-lg border border-mist p-3 text-center text-xs", isActive(href) ? "bg-forest-tint font-semibold text-forest-deep" : "text-charcoal")}>
                  <Icon aria-hidden className="size-5 text-forest" />
                  {label}
                </Link>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-muted">Early access with sample data · <Link href="/policy" className="font-semibold text-forest underline">Terms and privacy</Link></p>
          </div>
        </div>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid h-[var(--nav-h)] grid-cols-5 border-t border-mist bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(({ href, label, icon: Icon, badge }) => {
          const active = isActive(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cx("relative flex flex-col items-center justify-center gap-0.5 text-[11px]", active ? "font-semibold text-forest" : "text-muted")}>
              <span className="relative">
                <Icon aria-hidden className="size-[22px]" />
                {badge === "approvals" && waitingOnMe.length > 0 && (
                  <span className="num absolute -right-2.5 -top-1.5 flex size-[18px] items-center justify-center rounded-full bg-forest text-[10px] font-semibold text-white">{waitingOnMe.length}</span>
                )}
              </span>
              {label}
            </Link>
          );
        })}
        <button type="button" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} className={cx("flex flex-col items-center justify-center gap-0.5 text-[11px]", moreActive || moreOpen ? "font-semibold text-forest" : "text-muted")}>
          <Ellipsis aria-hidden className="size-[22px]" />
          More
        </button>
      </nav>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="lg:pl-64">
        <Header />
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-[calc(var(--nav-h)+3rem)] pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
