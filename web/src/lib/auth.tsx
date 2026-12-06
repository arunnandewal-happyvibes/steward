"use client";

/**
 * Real accounts for early access: sign in with Google or with a 6-digit code sent to your email, then
 * verify the email once with a code. The workspace itself still shows sample data.
 * Verification is recorded by the database (verify_email), never by the browser.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { BASE_PATH } from "./site";
import { deviceInfo } from "./device";
import { AUTH_ENABLED, supabase, TERMS_VERSION } from "./supabase";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  signed_up_with: string;
  email_verified_at: string | null;
  terms_version: string | null;
  terms_accepted_at: string | null;
  created_at: string;
};

export type SignInEvent = {
  id: number;
  at: string;
  method: string | null;
  device_type: string | null;
  os: string | null;
  browser: string | null;
  screen: string | null;
  language: string | null;
  time_zone: string | null;
  installed_app: boolean | null;
  country: string | null;
  region: string | null;
  city: string | null;
  location_source: string | null;
  ip_prefix: string | null;
};

type AuthValue = {
  enabled: boolean;
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  verified: boolean;
  sendCode: (email: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  signInWithGoogle: () => Promise<string | null>;
  noteTermsAgreed: () => void;
  signOut: () => Promise<void>;
  deleteAccount: (confirmEmail: string) => Promise<string | null>;
  loadSignIns: () => Promise<SignInEvent[]>;
};

const AuthContext = createContext<AuthValue | null>(null);
const TERMS_KEY = "steward-terms-agreed";
const RECORDED_KEY = "steward-recorded-sessions";

/** Reads a claim from the signed session token (no verification needed: the server checks it). */
function claims(session: Session): { session_id?: string; amr?: { method: string }[] } {
  try {
    const part = session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part));
  } catch {
    return {};
  }
}

/** Plain-language versions of the errors people are most likely to hit. */
function friendly(message: string): string {
  if (/expired|invalid/i.test(message) && /otp|token/i.test(message)) return "That code is wrong or has expired. Check the latest email, or send a new code.";
  if (/rate limit|security purposes|too many/i.test(message)) return "Too many attempts. Please wait a minute and try again.";
  if (/provider is not enabled/i.test(message)) return "Google sign-in isn’t switched on yet. Use the email code for now.";
  if (/signups not allowed|user not found/i.test(message)) return "No account found for that email.";
  return message || "Something went wrong. Please try again.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(AUTH_ENABLED);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!supabase || !s) return setProfile(null);
    const { data } = await supabase.from("profiles").select("*").eq("id", s.user.id).maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  /** Once per session: agreed terms, and a sign-in record with device and approximate location. */
  const afterSignIn = useCallback(async (s: Session) => {
    if (!supabase) return;
    const c = claims(s);
    const id = c.session_id ?? s.access_token.slice(-16);
    const seen: string[] = JSON.parse(localStorage.getItem(RECORDED_KEY) ?? "[]");
    if (seen.includes(id)) return;
    localStorage.setItem(RECORDED_KEY, JSON.stringify([id, ...seen].slice(0, 20)));
    if (sessionStorage.getItem(TERMS_KEY) === TERMS_VERSION) {
      await supabase.rpc("accept_terms", { version: TERMS_VERSION });
      sessionStorage.removeItem(TERMS_KEY);
    }
    const method = c.amr?.some((m) => m.method === "oauth") ? "google" : "email";
    await supabase.functions.invoke("record-sign-in", { body: { method, ...deviceInfo() } }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session);
      if (data.session) await afterSignIn(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Supabase calls can't run inside this callback, so defer them.
      setTimeout(async () => {
        await loadProfile(s);
        if (s && event === "SIGNED_IN") await afterSignIn(s);
      }, 0);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile, afterSignIn]);

  const sendCode = useCallback(async (email: string) => {
    if (!supabase) return "Sign-in isn’t set up.";
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    return error ? friendly(error.message) : null;
  }, []);

  const verifyCode = useCallback(async (email: string, code: string) => {
    if (!supabase) return "Sign-in isn’t set up.";
    const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
    if (error || !data.session) return friendly(error?.message ?? "");
    const v = await supabase.rpc("verify_email");
    if (v.error) return friendly(v.error.message);
    await loadProfile(data.session);
    return null;
  }, [loadProfile]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return "Sign-in isn’t set up.";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${BASE_PATH}/auth/callback/` },
    });
    return error ? friendly(error.message) : null;
  }, []);

  const noteTermsAgreed = useCallback(() => sessionStorage.setItem(TERMS_KEY, TERMS_VERSION), []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setProfile(null);
  }, []);

  const deleteAccount = useCallback(async (confirmEmail: string) => {
    if (!supabase) return "Sign-in isn’t set up.";
    const { error } = await supabase.functions.invoke("delete-account", { body: { confirmEmail } });
    if (error) {
      const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
      return body?.error ?? "Could not delete the account. Please try again.";
    }
    await supabase.auth.signOut();
    setProfile(null);
    return null;
  }, []);

  const loadSignIns = useCallback(async () => {
    if (!supabase) return [];
    const { data } = await supabase.from("sign_in_events").select("*").order("at", { ascending: false }).limit(20);
    return (data as SignInEvent[] | null) ?? [];
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      enabled: AUTH_ENABLED,
      loading,
      session,
      profile,
      verified: !!profile?.email_verified_at,
      sendCode,
      verifyCode,
      signInWithGoogle,
      noteTermsAgreed,
      signOut,
      deleteAccount,
      loadSignIns,
    }),
    [loading, session, profile, sendCode, verifyCode, signInWithGoogle, noteTermsAgreed, signOut, deleteAccount, loadSignIns],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
