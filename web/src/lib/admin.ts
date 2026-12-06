import { NAV } from "@/components/nav";
import { supabase } from "./supabase";

export type Period = "7d" | "30d" | "all";
export const PERIODS: { id: Period; label: string }[] = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "all", label: "All time" },
];
export function since(p: Period) {
  if (p === "all") return "2000-01-01T00:00:00Z";
  return new Date(Date.now() - (p === "7d" ? 7 : 30) * 86_400_000).toISOString();
}

export type Overview = { accounts: number; verified: number; active_users: number; page_views: number; clicks: number; sign_ins: number };
export type PageRow = { route: string; views: number; users: number; last_at: string };
export type ActionRow = { route: string; label: string; clicks: number; users: number; last_at: string };
export type FeatureUser = { user_id: string; email: string | null; full_name: string | null; uses: number; first_at: string; last_at: string };

/** Every page in the product (sign-in steps aren't tracked, so they aren't listed), so pages nobody opened show up as unused rather than being missing. */
export const KNOWN_ROUTES: { route: string; name: string }[] = [
  ...NAV.map((n) => ({ route: n.href, name: n.label })),
  { route: "/compliance/tax", name: "TDS and GST" },
  { route: "/compliance/filings/[id]", name: "Filing detail" },
  { route: "/billing/formula", name: "Billing formula" },
  { route: "/collections/unmatched", name: "Unmatched entries" },
  { route: "/collections/dues", name: "Dues and ageing" },
  { route: "/collections/dues/[flat]", name: "Flat ledger" },
  { route: "/approvals/new", name: "Capture a bill" },
  { route: "/approvals/[id]", name: "Bill detail" },
  { route: "/vendors/[id]", name: "Vendor profile" },
  { route: "/month-end/audit", name: "Audit pack" },
  { route: "/savings", name: "Savings" },
  { route: "/account", name: "Your account" },
  { route: "/policy", name: "Terms and privacy" },
].filter((r, i, all) => all.findIndex((x) => x.route === r.route) === i);

export const routeName = (route: string) => KNOWN_ROUTES.find((r) => r.route === route)?.name ?? route;

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error("Accounts aren’t switched on.");
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const isAdmin = () => rpc<boolean>("is_admin", {});
export const overview = (p: Period) => rpc<Overview[]>("admin_overview", { since: since(p) }).then((r) => r[0]);
export const topPages = (p: Period) => rpc<PageRow[]>("admin_top_pages", { since: since(p) });
export const topActions = (p: Period) => rpc<ActionRow[]>("admin_top_actions", { since: since(p) });
export const featureUsers = (kind: "page" | "click", route: string, label: string | null, p: Period) =>
  rpc<FeatureUser[]>("admin_feature_users", { p_kind: kind, p_route: route, p_label: label, since: since(p) });

/** "1 view", "2 views". */
export const plural = (count: number, one: string, many = `${one}s`) => `${Number(count).toLocaleString("en-IN")} ${Number(count) === 1 ? one : many}`;
