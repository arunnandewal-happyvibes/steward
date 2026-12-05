/**
 * Money and date formatting.
 * Money is always integer paise (architecture.md 3.1). Never use floats for amounts.
 */

export type Paise = number & { readonly __unit: "paise" };

/** Whole rupees to paise. Throws on non-integers so float money cannot sneak in. */
export function rupees(amount: number): Paise {
  if (!Number.isInteger(amount)) throw new Error(`rupees() needs a whole number, got ${amount}`);
  return (amount * 100) as Paise;
}

export function paise(amount: number): Paise {
  if (!Number.isInteger(amount)) throw new Error(`paise() needs an integer, got ${amount}`);
  return amount as Paise;
}

export function sumPaise(values: Paise[]): Paise {
  return values.reduce((a, b) => a + b, 0) as Paise;
}

const grouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹4,25,000 (Indian grouping). Shows paise only when present: ₹1,234.50 */
export function formatINR(value: Paise): string {
  const negative = value < 0;
  const abs = Math.abs(value);
  const whole = Math.trunc(abs / 100);
  const fraction = abs % 100;
  const text = `₹${grouping.format(whole)}${fraction ? "." + String(fraction).padStart(2, "0") : ""}`;
  return negative ? `−${text}` : text;
}

/** Short form for tight tiles: ₹2.1L, ₹82k. Display only. */
export function formatINRShort(value: Paise): string {
  const r = Math.trunc(value / 100);
  if (r >= 1_00_00_000) return `₹${trim(r / 1_00_00_000)}Cr`;
  if (r >= 1_00_000) return `₹${trim(r / 1_00_000)}L`;
  if (r >= 1_000) return `₹${trim(r / 1_000)}k`;
  return `₹${r}`;
}
const trim = (n: number) => (Math.round(n * 10) / 10).toString();

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** ISO date (YYYY-MM-DD) to "12 Dec 2026". Parsed by hand so the result never depends on time zone. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
}

export function dayMonth(iso: string): { day: string; month: string } {
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { day: String(d), month: MONTHS[m - 1].toUpperCase() };
}

/** Whole days from `fromIso` to `toIso` (both YYYY-MM-DD). */
export function daysBetween(fromIso: string, toIso: string): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / 86_400_000);
}

export function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}
