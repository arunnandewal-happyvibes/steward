import {
  BadgeCheck, FileText, FolderLock, Headset, House, ListChecks, PiggyBank, ReceiptText, Settings, Store, Users, Wallet, type LucideIcon,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: "approvals" };

/** The workspace's main sections, in menu order. Shared by the shell and the admin page. */
export const NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/savings", label: "Savings", icon: PiggyBank },
  { href: "/billing", label: "Billing", icon: ReceiptText },
  { href: "/collections", label: "Collections", icon: Wallet },
  { href: "/approvals", label: "Approvals", icon: ListChecks, badge: "approvals" },
  { href: "/vendors", label: "Vendors", icon: Store },
  { href: "/compliance", label: "Tax and Filings", icon: FileText },
  { href: "/month-end", label: "Month-End and Audit", icon: BadgeCheck },
  { href: "/helpdesk", label: "Helpdesk", icon: Headset },
  { href: "/agm", label: "AGM and Meetings", icon: Users },
  { href: "/vault", label: "Vault and Handover", icon: FolderLock },
  { href: "/settings", label: "Settings", icon: Settings },
];
