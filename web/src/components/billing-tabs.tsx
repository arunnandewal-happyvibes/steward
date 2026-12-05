"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useProto } from "@/lib/store";
import { cx } from "./ui";

export function BillingTabs() {
  const path = usePathname();
  const { formulaProposal } = useProto();
  const pending = formulaProposal && !formulaProposal.approvedBy;
  const tabs = [
    { href: "/billing", label: "Billing run review", active: path === "/billing" },
    { href: "/billing/formula", label: "Billing formula", active: path === "/billing/formula", badge: pending ? "Change pending" : undefined },
  ];
  return (
    <nav aria-label="Billing" className="-mx-4 mb-6 overflow-x-auto border-b border-mist px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link href={t.href} aria-current={t.active ? "page" : undefined} className={cx("-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold", t.active ? "border-forest text-forest" : "border-transparent text-muted hover:text-charcoal")}>
              {t.label}
              {t.badge && <span className="rounded-full bg-brass-tint px-1.5 text-[11px] text-brass-text">{t.badge}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
