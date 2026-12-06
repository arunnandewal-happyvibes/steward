/**
 * Steward's own registrations, documents and checks: what a real launch needs, and where each stands.
 * This list is the single source for the "Terms and privacy" page and docs/research/launch-readiness.md.
 * Update a status here when it changes; the page shows it as it is, including what isn't done.
 */
import { AUTH_ENABLED } from "./supabase";

export type ComplianceStatus = "done" | "in-progress" | "not-started" | "not-yet-needed";

export type ComplianceItem = {
  id: string;
  group: "Business and legal" | "Data protection" | "Tax" | "Security and operations";
  title: string;
  /** Why it is needed, in plain words. */
  why: string;
  owner: string;
  status: ComplianceStatus;
  note?: string;
  /** Set when status becomes "done": date and a pointer to the proof (certificate number, signed copy). */
  doneOn?: string;
  proof?: string;
};

export const COMPLIANCE_UPDATED = "2026-12-06";

export const complianceItems: ComplianceItem[] = [
  // Business and legal
  { id: "entity", group: "Business and legal", title: "Company registration for Steward", why: "A registered business signs contracts with societies and owns Steward’s accounts.", owner: "Founder", status: "not-started" },
  { id: "trademark", group: "Business and legal", title: "Trademark search and filing for “Steward”", why: "“Steward” is a common word; it must be cleared before a public launch.", owner: "Founder, with a trademark attorney", status: "not-started" },
  { id: "domain", group: "Business and legal", title: "Steward’s own web address", why: "The early-access link is on GitHub Pages until Steward has its own domain.", owner: "Founder", status: "not-started" },
  { id: "terms", group: "Business and legal", title: "Terms of use, reviewed by a lawyer", why: "Sets out what Steward does and doesn’t do for a society.", owner: "Founder, with a lawyer", status: "in-progress", note: "This early-access notice is a plain-language draft. It has not been reviewed by a lawyer." },
  { id: "money", group: "Business and legal", title: "Legal view on handling society money", why: "Collecting or holding money for others needs RBI authorisation. Steward is designed not to touch funds.", owner: "Lawyer", status: "not-started" },
  { id: "e-approvals", group: "Business and legal", title: "Legal view on electronic committee approvals", why: "Confirms when a one-tap approval is a valid record for a society.", owner: "Lawyer", status: "not-started" },

  // Data protection
  { id: "privacy", group: "Data protection", title: "Privacy notice under the DPDP Act 2023 and Rules 2025", why: "Tells people what personal data is used, why, and their rights.", owner: "Founder, with a lawyer", status: "in-progress", note: "This page is the early-access notice. A full notice is needed before any real personal data is used." },
  { id: "dpa", group: "Data protection", title: "Data processing agreement with each society", why: "The society decides how its members’ data is used; Steward processes it on the society’s behalf.", owner: "Lawyer", status: "not-yet-needed", note: "Needed before the first society’s real data goes in." },
  { id: "grievance", group: "Data protection", title: "Contact for questions and grievances", why: "People must be able to reach Steward about their data.", owner: "Founder", status: "in-progress", note: "A contact address will be published here." },
  AUTH_ENABLED
    ? { id: "breach", group: "Data protection", title: "Personal data breach procedure", why: "Breaches must be reported to the Data Protection Board and the people affected.", owner: "Build and on-call lead", status: "not-started", note: "Needed now: Steward stores account details (email, name, sign-in history)." }
    : { id: "breach", group: "Data protection", title: "Personal data breach procedure", why: "Breaches must be reported to the Data Protection Board and the people affected.", owner: "Build and on-call lead", status: "not-yet-needed", note: "Needed once Steward stores real personal data." },
  { id: "processors", group: "Data protection", title: "Agreements with service providers", why: "Supabase (accounts, Mumbai), the email sender and the location lookup handle personal data for Steward.", owner: "Founder", status: AUTH_ENABLED ? "not-started" : "not-yet-needed", note: AUTH_ENABLED ? "Their standard terms apply for now; reviewed agreements are pending." : undefined },

  // Tax
  { id: "gst-reg", group: "Tax", title: "GST registration for Steward", why: "Needed once Steward bills societies above the threshold, or as societies require.", owner: "Founder, with a CA", status: "not-yet-needed" },
  { id: "ca-partner", group: "Tax", title: "CA partner agreement and sign-off of tax rules", why: "Every TDS and GST rule in Steward is a draft until a CA signs it off.", owner: "Founder", status: "not-started" },

  // Security and operations
  { id: "cert-in", group: "Security and operations", title: "CERT-In contact and incident runbook", why: "Listed cyber incidents must be reported to CERT-In within 6 hours.", owner: "Build and on-call lead", status: "not-started" },
  { id: "logs", group: "Security and operations", title: "System logs kept 180 days in India", why: "Required by CERT-In once Steward runs its own systems.", owner: "Build and on-call lead", status: AUTH_ENABLED ? "not-started" : "not-yet-needed", note: AUTH_ENABLED ? "Accounts run on Supabase in Mumbai; log retention is not yet set to 180 days." : "Early access has no servers of its own." },
  { id: "dlt", group: "Security and operations", title: "SMS sender registration (TRAI DLT)", why: "Needed to send one-time sign-in codes by SMS.", owner: "Founder", status: "not-yet-needed", note: "Needs the company registration first." },
  { id: "pentest", group: "Security and operations", title: "Independent security review and penetration test", why: "Done before the first society’s real data goes in.", owner: "Build and on-call lead", status: "not-yet-needed" },
];

export const COMPLIANCE_STATUS_LABEL: Record<ComplianceStatus, string> = {
  done: "Done",
  "in-progress": "In progress",
  "not-started": "Not started",
  "not-yet-needed": "Needed later",
};
