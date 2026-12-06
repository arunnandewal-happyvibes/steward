"use client";

/**
 * Usage telemetry: page views and clicks on cards, links and buttons, linked to the signed-in account.
 * Disclosed on the Terms and privacy page. Only signed-in, verified users are tracked, and the admin page
 * itself isn't. Nothing typed into a field is ever recorded: only the label of what was clicked.
 */
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type Event = { kind: "page" | "click"; route: string; path: string; label?: string | null; target?: string | null; visit_id: string };

/** Pages whose address carries an id are counted together under one pattern. */
const PATTERNS: [RegExp, string][] = [
  [/^\/approvals\/(?!new$)[^/]+$/, "/approvals/[id]"],
  [/^\/vendors\/[^/]+$/, "/vendors/[id]"],
  [/^\/compliance\/filings\/[^/]+$/, "/compliance/filings/[id]"],
  [/^\/collections\/dues\/[^/]+$/, "/collections/dues/[flat]"],
];

export function normalise(pathname: string) {
  const path = (pathname.replace(/\/+$/, "") || "/").slice(0, 200);
  const route = PATTERNS.find(([re]) => re.test(path))?.[1] ?? path;
  return { path, route };
}

/** The admin page and the sign-in steps aren't counted: they would only measure the measuring. */
const untracked = (path: string) => path.startsWith("/admin") || path.startsWith("/auth") || path === "/sign-in" || path === "/verify" || path === "/";

/** What a person would call the thing they clicked: its tracking name, accessible name or visible text. */
function labelOf(el: HTMLElement): string | null {
  const named = el.closest<HTMLElement>("[data-track]")?.dataset.track;
  const text = named ?? el.getAttribute("aria-label") ?? el.innerText ?? el.textContent ?? "";
  const clean = text.replace(/\s+/g, " ").trim();
  return clean ? clean.slice(0, 80) : null;
}

export function TelemetryTracker() {
  const pathname = usePathname();
  const { enabled, session, verified } = useAuth();
  const on = enabled && !!session && verified;
  const token = useRef<string | null>(null);
  token.current = session?.access_token ?? null;
  const queue = useRef<Event[]>([]);
  const visit = useRef<string>("");

  if (!visit.current && typeof window !== "undefined") visit.current = crypto.randomUUID();

  const flush = useRef(async () => {
    if (!supabase || queue.current.length === 0) return;
    const batch = queue.current.splice(0, queue.current.length);
    const { error } = await supabase.from("telemetry_events").insert(batch);
    if (error) queue.current.unshift(...batch.slice(-50)); // keep a few to retry, never grow without limit
  });

  /** When the page is closing, send what's left with a request the browser finishes after the page is gone. */
  const flushOnExit = useRef(() => {
    if (!URL_ || !KEY || !token.current || queue.current.length === 0) return;
    const batch = queue.current.splice(0, queue.current.length);
    fetch(`${URL_}/rest/v1/telemetry_events`, {
      method: "POST",
      keepalive: true,
      headers: { apikey: KEY, Authorization: `Bearer ${token.current}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(batch),
    }).catch(() => undefined);
  });

  // Page views.
  useEffect(() => {
    if (!on || !pathname) return;
    const { path, route } = normalise(pathname);
    if (untracked(path)) return;
    queue.current.push({ kind: "page", route, path, visit_id: visit.current });
  }, [on, pathname]);

  // Clicks on links, buttons and cards.
  useEffect(() => {
    if (!on) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("a, button, [role='button'], [role='tab'], [role='menuitem'], [role='menuitemradio'], [data-track]");
      if (!el) return;
      const { path, route } = normalise(window.location.pathname.replace(process.env.NEXT_PUBLIC_BASE_PATH ?? "", "") || "/");
      if (untracked(path)) return;
      const href = el instanceof HTMLAnchorElement ? el.getAttribute("href") : null;
      queue.current.push({ kind: "click", route, path, label: labelOf(el), target: href?.slice(0, 200) ?? null, visit_id: visit.current });
    };
    document.addEventListener("click", onClick, { capture: true });
    const send = flush.current;
    const timer = setInterval(() => send(), 3000);
    const onHide = () => document.visibilityState === "hidden" && flushOnExit.current();
    const onExit = () => flushOnExit.current();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onExit);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onExit);
      clearInterval(timer);
      send();
    };
  }, [on]);

  return null;
}
