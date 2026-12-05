import { notFound } from "next/navigation";
import { Card, LinkButton } from "@/components/ui";

const SECTIONS: Record<string, { title: string; what: string; group: string }> = {
  collections: { title: "Collections", what: "Daily bank reconciliation, receipts and the unmatched-entries list (workflow 2).", group: "C. Billing and collections" },
  vendors: { title: "Vendors", what: "Vendor list, profiles, contracts and new bill capture (workflow 3).", group: "D. Approvals and vendors" },
  "month-end": { title: "Month-end and audit", what: "Month-end close, the committee report and the annual audit pack (workflows 5 and 6).", group: "E. Tax and close" },
  helpdesk: { title: "Helpdesk", what: "Tickets, SLA timers, escalations and the monthly SLA report (workflow 8).", group: "F. Helpdesk" },
  agm: { title: "AGM and meetings", what: "Meeting planner, AGM pack, attendance and voting, minutes (workflow 9).", group: "G. AGM and meetings" },
  vault: { title: "Vault and handover", what: "Document vault, statutory registers, handover centre and access transfer (workflow 10).", group: "H. Continuity" },
  settings: { title: "Settings", what: "Society profile, billing formula, approval limits, roles and trusted devices.", group: "Settings" },
};

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const s = SECTIONS[section];
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-2xl py-8">
      <Card className="p-6 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brass-text">Not built yet · {s.group}</p>
        <h1 className="mt-2 font-serif text-[32px] leading-10">{s.title}</h1>
        <p className="mt-3 text-muted">{s.what}</p>
        <p className="mt-3 text-sm text-muted">This section is in the 34-screen inventory but has no design yet. Tell me which section should come next.</p>
        <LinkButton href="/home" variant="secondary" className="mt-6">Back to home</LinkButton>
      </Card>
    </div>
  );
}

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}
