import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CircleCheck, CircleDashed, Clock } from "lucide-react";
import { Card, CardHeader, Chip } from "@/components/ui";
import { COMPLIANCE_STATUS_LABEL, COMPLIANCE_UPDATED, complianceItems, type ComplianceItem, type ComplianceStatus } from "@/lib/compliance";
import { formatDate } from "@/lib/format";
import { asset } from "@/lib/site";
import { AUTH_ENABLED } from "@/lib/supabase";

export const metadata: Metadata = { title: "Terms and privacy · Steward early access" };

const GROUPS: ComplianceItem["group"][] = ["Business and legal", "Data protection", "Tax", "Security and operations"];

function StatusChip({ s }: { s: ComplianceStatus }) {
  const label = COMPLIANCE_STATUS_LABEL[s];
  if (s === "done") return <Chip tone="approved" icon={CircleCheck}>{label}</Chip>;
  if (s === "in-progress") return <Chip tone="info" icon={Clock}>{label}</Chip>;
  if (s === "not-started") return <Chip tone="pending" icon={CircleDashed}>{label}</Chip>;
  return <Chip tone="draft" icon={CalendarClock}>{label}</Chip>;
}

export default function PolicyPage() {
  const open = complianceItems.filter((i) => i.status !== "done").length;
  return (
    <main className="mx-auto max-w-3xl px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(2rem+env(safe-area-inset-top))] sm:px-6">
      <Link href="/sign-in" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest"><ArrowLeft aria-hidden className="size-4" />Back to Steward</Link>
      <div className="mt-6 flex items-center gap-3">
        <img src={asset("/logo-mark.svg")} alt="" className="size-10 rounded-lg" />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brass-text">Early access</p>
          <h1 className="font-serif text-[32px] leading-10">Terms and privacy</h1>
        </div>
      </div>
      <p className="num mt-2 text-sm text-muted">Updated {formatDate(COMPLIANCE_UPDATED)}</p>

      <div className="mt-6 space-y-6 text-[15px] leading-6">
        <Card className="p-5 sm:p-6">
          <h2 className="font-serif text-2xl">Where Steward stands today</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Steward is in early access. It is not yet a registered company, and the registrations and documents a full launch needs are still in progress. They are listed below with their status, and this page is updated as each one is completed.</li>
            <li>You are trying the committee workspace with a fictional society, Amberwood Enclave. Every name, flat, vendor and amount is sample data.</li>
            {AUTH_ENABLED ? (
              <li>Your account is real. You sign in with Google or with a code sent to your email, and every account confirms its email once with a code.</li>
            ) : (
              <li>There are no real accounts yet. Sign-in accepts any 6-digit code, and no code is sent.</li>
            )}
            <li>Tax rules, due dates and savings figures shown are drafts and examples. They are not tax, legal or financial advice, and a chartered accountant has not yet signed them off.</li>
          </ul>
        </Card>

        <Card className="border-brass p-5 sm:p-6">
          <h2 className="font-serif text-2xl">Please don’t enter real information</h2>
          <p className="mt-2">{AUTH_ENABLED ? "Apart from your own email address to sign in, use" : "Use"} only the sample data. Don’t type real names, phone numbers, email addresses, bank details, PAN or GST numbers, or your society’s real figures into any field of the workspace.</p>
        </Card>

        {AUTH_ENABLED && (
          <Card className="p-5 sm:p-6">
            <h2 className="font-serif text-2xl">What Steward records about you, and why</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li><strong className="font-semibold">Your account:</strong> your email address, and your name and profile photo if you sign in with Google. Used to identify you.</li>
              <li><strong className="font-semibold">Your consent and verification:</strong> when you agreed to this notice and which version, and when you verified your email.</li>
              <li><strong className="font-semibold">Each sign-in:</strong> the time and method; your device type, operating system, browser and screen size; your language and time zone; whether you used the installed app; your approximate country (and region or city where available), worked out from your network address; and the first part of that address. The full IP address isn’t stored. Used to show you your sign-in history and to spot sign-ins from a new device or country.</li>
              <li><strong className="font-semibold">How you use Steward:</strong> which pages you open and which cards, links and buttons you click (by their label), with the time, linked to your account. Never anything you type into a field. Used by the Steward team to see which features work and which are least used. Only Steward admins can see it.</li>
              <li><strong className="font-semibold">Not collected:</strong> precise GPS location, contacts, phone number, or anything else on your device.</li>
              <li><strong className="font-semibold">Who handles it:</strong> Supabase stores accounts in its Mumbai (India) region and sends the codes. Google is involved only if you choose Google sign-in. A location service receives your network address to estimate the country.</li>
              <li><strong className="font-semibold">How long:</strong> until you delete your account. You can see everything listed here, and delete your account, from “Your account” in the menu under your name.</li>
            </ul>
          </Card>
        )}

        <Card className="p-5 sm:p-6">
          <h2 className="font-serif text-2xl">What happens to what you do here</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>Everything you do (approvals, notes, captured bills) is saved only in this browser, on this device, so you can pick up where you left off. Steward does not receive it.</li>
            <li>To clear it, choose “Reset sample data” from the menu under your name, or clear this site’s data in your browser.</li>
            <li>{AUTH_ENABLED ? "Steward uses no cookies, third-party analytics or advertising trackers; its own usage records are described above. The only other service the app talks to is Supabase, for your account. Your sign-in is kept in this browser’s storage so you stay signed in." : "Steward uses no cookies, analytics or tracking, and the app makes no calls to other services."} Fonts and images are served with the app.</li>
            <li>The app is hosted on GitHub Pages. GitHub may record your IP address when it serves the pages, as described in the <a className="font-semibold text-forest underline" href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener noreferrer" target="_blank">GitHub privacy statement</a>.</li>
          </ul>
        </Card>

        <Card>
          <CardHeader eyebrow={`${open} of ${complianceItems.length} still open`} title="Registrations and documents" />
          {GROUPS.map((g) => (
            <div key={g} className="border-t border-mist first:border-t-0">
              <p className="px-5 pt-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted sm:px-6">{g}</p>
              <ul className="divide-y divide-mist">
                {complianceItems.filter((i) => i.group === g).map((i) => (
                  <li key={i.id} className="grid grid-cols-1 gap-2 px-5 py-3 sm:grid-cols-[1fr_auto] sm:gap-4 sm:px-6">
                    <div className="min-w-0">
                      <p className="font-semibold">{i.title}</p>
                      <p className="text-[13px] text-muted">{i.why}</p>
                      {i.note && <p className="mt-1 text-[13px]">{i.note}</p>}
                      {i.status === "done" && i.doneOn && <p className="num mt-1 text-xs text-muted">Done {formatDate(i.doneOn)}{i.proof ? ` · ${i.proof}` : ""}</p>}
                    </div>
                    <div className="sm:text-right"><StatusChip s={i.status} /></div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-serif text-2xl">Questions and changes</h2>
          <p className="mt-2">A contact address for questions and grievances will be published on this page. Until then, please contact the person who shared this link with you. When this page changes, the date at the top changes too.</p>
        </Card>
      </div>
    </main>
  );
}
