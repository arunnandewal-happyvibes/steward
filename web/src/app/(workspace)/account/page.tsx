"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, LogOut, MonitorSmartphone, Trash2 } from "lucide-react";
import { ErrorNote } from "@/components/auth-ui";
import { Button, Card, CardHeader, Chip, PageTitle } from "@/components/ui";
import { useAuth, type SignInEvent } from "@/lib/auth";

/** Date and time in Indian format, for example 06 Dec 2026, 4:05 PM. */
function when(iso: string) {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
  return `${date}, ${time}`;
}

function place(e: SignInEvent) {
  const parts = [e.city, e.region, e.country].filter(Boolean);
  return parts.length ? `${parts.join(", ")} (from network)` : "Not available";
}

export default function AccountPage() {
  const router = useRouter();
  const { enabled, profile, session, signOut, deleteAccount, loadSignIns } = useAuth();
  const [events, setEvents] = useState<SignInEvent[] | null>(null);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (enabled && session) loadSignIns().then(setEvents);
  }, [enabled, session, loadSignIns]);

  if (!enabled || !profile) {
    return (
      <>
        <PageTitle title="Your account" />
        <Card className="p-6"><p className="text-sm text-muted">Accounts aren’t switched on in this copy of Steward. Everyone uses the sample sign-in.</p></Card>
      </>
    );
  }

  const remove = async () => {
    setError(null);
    setDeleting(true);
    const err = await deleteAccount(confirm);
    setDeleting(false);
    if (err) return setError(err);
    router.replace("/sign-in");
  };

  return (
    <>
      <PageTitle eyebrow="Account" title="Your account" sub="What Steward holds about you, and your sign-in history." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Profile" />
            <dl className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2 sm:p-6">
              <div><dt className="text-xs text-muted">Email</dt><dd className="break-all font-medium">{profile.email}</dd></div>
              <div><dt className="text-xs text-muted">Name</dt><dd className="font-medium">{profile.full_name ?? "Not given"}</dd></div>
              <div>
                <dt className="text-xs text-muted">Email verified</dt>
                <dd>{profile.email_verified_at ? <Chip tone="approved" icon={CircleCheck}>Verified {when(profile.email_verified_at)}</Chip> : <Chip tone="pending">Not verified</Chip>}</dd>
              </div>
              <div><dt className="text-xs text-muted">Account created with</dt><dd className="font-medium">{profile.signed_up_with === "google" ? "Google" : "Email code"} · {when(profile.created_at)}</dd></div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Terms and privacy notice</dt>
                <dd className="font-medium">{profile.terms_accepted_at ? `Version ${profile.terms_version}, agreed ${when(profile.terms_accepted_at)}` : "Not recorded"}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader eyebrow="Last 20" title="Sign-in history" icon={MonitorSmartphone} />
            {events === null ? (
              <p className="p-5 text-sm text-muted sm:p-6">Loading…</p>
            ) : events.length === 0 ? (
              <p className="p-5 text-sm text-muted sm:p-6">No sign-ins recorded yet.</p>
            ) : (
              <ul className="divide-y divide-mist">
                {events.map((e) => (
                  <li key={e.id} className="px-5 py-3 text-sm sm:px-6">
                    <p className="num font-semibold">{when(e.at)} <span className="font-normal text-muted">· {e.method === "google" ? "Google" : "Email code"}</span></p>
                    <p className="text-[13px] text-muted">
                      {[e.device_type && e.device_type[0].toUpperCase() + e.device_type.slice(1), e.os, e.browser, e.installed_app ? "installed app" : "browser"].filter(Boolean).join(" · ")}
                      {e.screen ? ` · screen ${e.screen}` : ""}
                    </p>
                    <p className="text-[13px] text-muted">Location: {place(e)} · time zone {e.time_zone ?? "unknown"} · language {e.language ?? "unknown"}{e.ip_prefix ? ` · network ${e.ip_prefix}` : ""}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">Recorded to spot sign-ins from a new device or country. Only you can see this list. The full IP address isn’t stored.</p>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <Button variant="secondary" className="w-full" icon={LogOut} onClick={async () => { await signOut(); router.replace("/sign-in"); }}>Sign out</Button>
          </Card>
          <Card className="p-5 sm:p-6">
            <p className="font-semibold">Delete your account</p>
            <p className="mt-1 text-[13px] text-muted">Removes your profile and sign-in history straight away. This can’t be undone.</p>
            <label className="mt-4 block text-sm">
              <span className="text-xs font-semibold">Type your email to confirm</span>
              <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" className="mt-1 h-10 w-full rounded-lg border border-mist bg-ivory px-3 focus:border-forest focus:outline-none" />
            </label>
            <Button variant="secondary" className="mt-3 w-full text-brick" icon={Trash2} disabled={deleting || confirm.trim().toLowerCase() !== profile.email.toLowerCase()} onClick={remove}>
              {deleting ? "Deleting…" : "Delete my account"}
            </Button>
            {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
          </Card>
        </div>
      </div>
    </>
  );
}
