// Records one sign-in: device details reported by the browser, plus an approximate location and a
// shortened IP address worked out here on the server. Used to show users their own sign-in history
// and, later, to warn about a new device or country (architecture.md 3.5).
import { admin, caller } from "../_shared/admin.ts";
import { cors, json } from "../_shared/cors.ts";

const text = (v: unknown, max = 64) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

function clientIp(req: Request): string | null {
  const real = req.headers.get("x-real-ip");
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0];
  return (real ?? fwd ?? "").trim() || null;
}

/** Keeps the network part only: 203.0.113.x, or the first four groups of an IPv6 address. */
function prefix(ip: string | null): string | null {
  if (!ip) return null;
  if (ip.includes(".")) return ip.split(".").slice(0, 3).join(".") + ".x";
  if (ip.includes(":")) return ip.split(":").slice(0, 4).join(":") + "::";
  return null;
}

function isPublic(ip: string | null) {
  return !!ip && !/^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1|fc|fd|fe80)/i.test(ip);
}

/** Approximate location from the IP address, if a lookup service is configured (see docs/setup). */
async function locate(ip: string | null) {
  const token = Deno.env.get("IPINFO_TOKEN");
  if (!token || !isPublic(ip)) return null;
  try {
    const r = await fetch(`https://api.ipinfo.io/lite/${encodeURIComponent(ip!)}?token=${token}`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const d = await r.json();
    return { country: text(d.country), region: text(d.region), city: text(d.city) };
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  const user = await caller(req);
  if (!user) return json(req, { error: "Sign in first" }, 401);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    // Device details are optional.
  }

  const ip = clientIp(req);
  const place = await locate(ip);
  const method = text(body.method, 16);

  const { error } = await admin.from("sign_in_events").insert({
    user_id: user.id,
    method: method === "google" || method === "email" ? method : null,
    device_type: text(body.deviceType, 16),
    os: text(body.os),
    browser: text(body.browser),
    screen: text(body.screen, 16),
    language: text(body.language, 16),
    time_zone: text(body.timeZone),
    installed_app: typeof body.installedApp === "boolean" ? body.installedApp : null,
    country: place?.country ?? null,
    region: place?.region ?? null,
    city: place?.city ?? null,
    location_source: place ? "network" : null,
    ip_prefix: prefix(ip),
  });
  if (error) return json(req, { error: "Could not record the sign-in" }, 500);
  return json(req, { ok: true });
});
