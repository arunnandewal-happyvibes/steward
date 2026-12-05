"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleAlert, Clock, Gavel, Mail } from "lucide-react";
import type { BucketId } from "@/lib/dues";
import { useReconciliation } from "@/lib/store";
import { Chip, cx } from "./ui";

/** Section tabs shared by the reconciliation, unmatched-entries and dues screens. */
export function CollectionsTabs() {
  const path = usePathname();
  const { pending } = useReconciliation();
  const tabs = [
    { href: "/collections", label: "Bank reconciliation", short: "Reconciliation", active: path === "/collections" },
    { href: "/collections/unmatched", label: "Unmatched entries", short: "Unmatched", count: pending.length, active: path === "/collections/unmatched" },
    { href: "/collections/dues", label: "Dues and ageing", short: "Dues", active: path.startsWith("/collections/dues") },
  ];
  return (
    <nav aria-label="Collections" className="-mx-4 mb-6 overflow-x-auto border-b border-mist px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={cx(
                "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-semibold sm:px-3",
                t.active ? "border-forest text-forest" : "border-transparent text-muted hover:text-charcoal",
              )}
            >
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.label}</span>
              {t.count ? <span className="num rounded-full bg-brass-tint px-1.5 text-[11px] text-brass-text">{t.count}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Ageing stage chip: always a text label with an icon, never colour alone. */
export function BucketChip({ bucket, children }: { bucket?: BucketId; children?: React.ReactNode }) {
  if (!bucket) return <Chip tone="approved">{children ?? "Paid up"}</Chip>;
  if (bucket === "0-30") return <Chip tone="info" icon={Clock}>{children ?? "0–30 days"}</Chip>;
  if (bucket === "31-60") return <Chip tone="pending" icon={Mail}>{children ?? "31–60 days"}</Chip>;
  if (bucket === "61-90") return <Chip tone="pending" icon={Gavel}>{children ?? "61–90 days"}</Chip>;
  return <Chip tone="overdue" icon={CircleAlert}>{children ?? "90+ days"}</Chip>;
}
