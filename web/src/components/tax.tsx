"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { daysBetween, formatDate } from "@/lib/format";
import { TODAY } from "@/lib/sample-data";
import type { FilingView } from "@/lib/store";
import { Chip, cx } from "./ui";

function SectionTabs({ label, tabs }: { label: string; tabs: { href: string; label: string; short: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="-mx-4 mb-6 overflow-x-auto border-b border-mist px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={cx("-mb-px flex items-center whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-semibold sm:px-3", t.active ? "border-forest text-forest" : "border-transparent text-muted hover:text-charcoal")}
            >
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ComplianceTabs() {
  const path = usePathname();
  return (
    <SectionTabs
      label="Tax and filings"
      tabs={[
        { href: "/compliance", label: "Compliance calendar", short: "Calendar", active: path === "/compliance" || path.startsWith("/compliance/filings") },
        { href: "/compliance/tax", label: "TDS and GST workspace", short: "TDS and GST", active: path === "/compliance/tax" },
      ]}
    />
  );
}

export function MonthEndTabs() {
  const path = usePathname();
  return (
    <SectionTabs
      label="Month-end and audit"
      tabs={[
        { href: "/month-end", label: "Month-end close and report", short: "Month-end", active: path === "/month-end" },
        { href: "/month-end/audit", label: "Annual audit and income-tax pack", short: "Audit pack", active: path === "/month-end/audit" },
      ]}
    />
  );
}

export const FILING_STATUS: Record<FilingView["status"], string> = {
  draft: "With the CA for review",
  pending: "Needs committee sign-off",
  approved: "Approved: Steward team to pay and file",
  filed: "Filed, proof on file",
};

/** Due-date chip for a filing: always words, never colour alone. */
export function DueChip({ f }: { f: FilingView }) {
  if (f.status === "filed") return <Chip tone="approved" icon={CircleCheck}>Filed {f.filedOn ? formatDate(f.filedOn) : ""}</Chip>;
  const left = daysBetween(TODAY, f.due);
  if (left < 0) return <Chip tone="overdue">Overdue by {-left} days</Chip>;
  if (left === 0) return <Chip tone="pending">Due today</Chip>;
  if (left <= 3) return <Chip tone="pending">Due in {left} {left === 1 ? "day" : "days"}</Chip>;
  return <Chip tone="draft">Due in {left} days</Chip>;
}
