// Deletes the caller's own account. The profile and sign-in history go with it (on delete cascade).
// Users can do this themselves from the Account page (DPDP Act: right to erasure).
import { admin, caller } from "../_shared/admin.ts";
import { cors, json } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "Method not allowed" }, 405);

  const user = await caller(req);
  if (!user) return json(req, { error: "Sign in first" }, 401);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    // handled below
  }
  // The user types their email to confirm, so a stray request can't delete an account.
  if (typeof body.confirmEmail !== "string" || body.confirmEmail.trim().toLowerCase() !== (user.email ?? "").toLowerCase()) {
    return json(req, { error: "Type your email address to confirm" }, 400);
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return json(req, { error: "Could not delete the account" }, 500);
  return json(req, { ok: true });
});
