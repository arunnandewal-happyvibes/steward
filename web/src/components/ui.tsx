import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Check, Clock, FileText, TriangleAlert } from "lucide-react";
import { formatINR, type Paise } from "@/lib/format";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** White card on ivory, 1px mist border, 8px radius, no shadow (brand: flat). */
export function Card({ className, children, as: Tag = "section" }: { className?: string; children: React.ReactNode; as?: "section" | "div" | "article" }) {
  return <Tag className={cx("rounded-lg border border-mist bg-white", className)}>{children}</Tag>;
}

export function CardHeader({ title, action, eyebrow, icon: Icon }: { title: React.ReactNode; action?: React.ReactNode; eyebrow?: string; icon?: LucideIcon }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-mist px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon aria-hidden className="mt-1 size-[18px] shrink-0 text-forest" />}
        <div className="min-w-0">
          {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{eyebrow}</p>}
          <h2 className="font-serif text-xl font-medium leading-7 text-charcoal">{title}</h2>
        </div>
      </div>
      {action && <div className="shrink-0 pt-1">{action}</div>}
    </div>
  );
}

export function Money({ value, className }: { value: Paise; className?: string }) {
  return <span className={cx("num whitespace-nowrap", className)}>{formatINR(value)}</span>;
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cx("text-[11px] font-semibold uppercase tracking-[0.06em] text-muted", className)}>{children}</p>;
}

export function PageTitle({ title, sub, eyebrow, action }: { title: string; sub?: React.ReactNode; eyebrow?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-brass-text">{eyebrow}</div>}
        <h1 className="font-serif text-[32px] font-medium leading-10 tracking-[-0.015em] lg:text-[40px] lg:leading-[48px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

type ChipTone = "approved" | "pending" | "overdue" | "draft" | "info";
const chipStyles: Record<ChipTone, string> = {
  approved: "bg-forest text-white border-forest",
  pending: "bg-white text-brass-text border-brass",
  overdue: "bg-brick text-white border-brick",
  draft: "bg-mist text-charcoal border-mist",
  info: "bg-forest-tint text-forest-deep border-forest-tint",
};
const chipIcons: Partial<Record<ChipTone, LucideIcon>> = { approved: Check, pending: Clock, overdue: TriangleAlert, draft: FileText };

/** Status chip: always carries a text label (and an icon), never colour alone. */
export function Chip({ tone, children, icon, className }: { tone: ChipTone; children: React.ReactNode; icon?: LucideIcon | false; className?: string }) {
  const Icon = icon === false ? null : icon ?? chipIcons[tone];
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold", chipStyles[tone], className)}>
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
const buttonStyles: Record<ButtonVariant, string> = {
  primary: "bg-forest text-white hover:bg-forest-deep border border-forest",
  secondary: "bg-white text-charcoal border border-mist hover:bg-panel",
  ghost: "text-forest hover:text-forest-deep",
  danger: "bg-brick text-white border border-brick hover:opacity-90",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  icon: Icon,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md"; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "md" ? "min-h-11 px-5 text-sm" : "min-h-9 px-3 text-[13px]",
        buttonStyles[variant],
        className,
      )}
    >
      {Icon && <Icon aria-hidden className="size-4" />}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "primary", className, icon: Icon, children }: { href: string; variant?: ButtonVariant; className?: string; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <Link href={href} className={cx("inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 text-sm font-semibold transition-colors", buttonStyles[variant], className)}>
      {Icon && <Icon aria-hidden className="size-4" />}
      {children}
    </Link>
  );
}

export function TextLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx("inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold text-forest hover:text-forest-deep", className)}>
      {children}
      <span aria-hidden>→</span>
    </Link>
  );
}

export function ProgressBar({ value, tone = "forest", label }: { value: number; tone?: "forest" | "brass"; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-mist">
      <div className={cx("h-full rounded-full", tone === "forest" ? "bg-forest" : "bg-brass")} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Avatar({ initials, tone = "mist" }: { initials: string; tone?: "mist" | "forest" | "brass" }) {
  const t = tone === "forest" ? "bg-forest text-white" : tone === "brass" ? "bg-brass-tint text-brass-text" : "bg-forest-tint text-forest-deep";
  return <span className={cx("inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold", t)}>{initials}</span>;
}

export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "brick" | "brass" }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">{label}</span>
      <span className={cx("num font-serif text-2xl leading-8", tone === "brick" ? "text-brick" : tone === "brass" ? "text-brass-text" : "text-charcoal")}>{value}</span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}

export function PrototypeNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md border border-dashed border-brass bg-brass-tint/50 px-3 py-2 text-xs text-brass-text">Prototype: {children}</p>;
}
