import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Accounts run on Supabase (docs/decisions/0002-accounts-backend.md). The URL and the publishable
 * (anon) key are public by design: what a user can read or change is enforced by row-level security
 * in the database. When they aren't set, the app falls back to the sample sign-in.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const AUTH_ENABLED = !!(url && key);

export const supabase: SupabaseClient | null = AUTH_ENABLED
  ? createClient(url!, key!, { auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

/** Version of the Terms and privacy notice users agree to. Change it when the notice changes materially. */
export const TERMS_VERSION = "2026-12-06";
