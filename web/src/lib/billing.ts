/**
 * The billing formula as data (architecture.md 3.4: per-tenant configuration is data, not code).
 * The billing run, flat ledgers and the formula preview all compute bills from here.
 */
import { Paise, paise, rupees, sumPaise } from "./format";

export type Method = "area" | "flat" | "hybrid";

export type Formula = {
  method: Method;
  /** Rate per sq ft of carpet area (area and hybrid methods). */
  perSqFt: Paise;
  /** Fixed common-amenities levy per flat (hybrid method). */
  fixedLevy: Paise;
  /** Same amount for every flat (flat-rate method). */
  flatRate: Paise;
  /** Sinking fund contribution per flat, added under every method. */
  sinkingFund: Paise;
  graceDays: number;
  lateFeeAnnualPct: number;
};

/** The formula in force for Lakeview Residency (sample). */
export const savedFormula: Formula = {
  method: "hybrid",
  perSqFt: paise(350),
  fixedLevy: rupees(1_500),
  flatRate: rupees(8_500),
  sinkingFund: rupees(0),
  graceDays: 15,
  lateFeeAnnualPct: 18,
};

export const METHODS: { id: Method; title: string; body: string }[] = [
  { id: "area", title: "Per square foot", body: "Each flat pays in proportion to its carpet area." },
  { id: "flat", title: "Flat rate", body: "Every flat pays the same amount, whatever its size." },
  { id: "hybrid", title: "Hybrid", body: "A rate per square foot plus a fixed common-amenities levy per flat." },
];

export type Breakdown = { area: Paise; fixed: Paise; sinking: Paise; total: Paise };

export function breakdownFor(f: Formula, sqft: number): Breakdown {
  const area = paise(f.method === "flat" ? 0 : sqft * f.perSqFt);
  const fixed = paise(f.method === "hybrid" ? f.fixedLevy : f.method === "flat" ? f.flatRate : 0);
  const sinking = f.sinkingFund;
  return { area, fixed, sinking, total: paise(area + fixed + sinking) };
}

export const monthlyFor = (f: Formula, sqft: number): Paise => breakdownFor(f, sqft).total;

/** Lakeview's 320 flats by carpet area (sample). Used to total a formula across the society. */
export const flatMix: { sqft: number; count: number }[] = [
  { sqft: 800, count: 14 }, { sqft: 1000, count: 10 }, { sqft: 1200, count: 13 }, { sqft: 1450, count: 6 },
  { sqft: 1850, count: 18 }, { sqft: 2000, count: 22 }, { sqft: 2100, count: 22 }, { sqft: 2400, count: 30 },
  { sqft: 2600, count: 30 }, { sqft: 3000, count: 32 }, { sqft: 3200, count: 36 }, { sqft: 3500, count: 36 },
  { sqft: 3800, count: 51 },
];

export function societyTotals(f: Formula): Breakdown {
  const parts = flatMix.map(({ sqft, count }) => {
    const b = breakdownFor(f, sqft);
    return { area: b.area * count, fixed: b.fixed * count, sinking: b.sinking * count };
  });
  const area = sumPaise(parts.map((p) => p.area as Paise));
  const fixed = sumPaise(parts.map((p) => p.fixed as Paise));
  const sinking = sumPaise(parts.map((p) => p.sinking as Paise));
  return { area, fixed, sinking, total: paise(area + fixed + sinking) };
}

/** Sample flats shown in the preview. */
export const previewFlats = [
  { label: "2BHK", sqft: 1450 },
  { label: "3BHK", sqft: 2100 },
  { label: "4BHK", sqft: 3400 },
];

/**
 * DRAFT, not confirmed by a CA. GST may apply to maintenance above ₹7,500 per member per month
 * once the society's annual turnover passes ₹20 lakh. Shown only as a flag to check, never as a computed tax.
 */
export const GST_CHECK_ABOVE: Paise = rupees(7_500);

/** "3.50" or "1,500" to paise, without floating-point maths. Returns null if it is not a valid amount. */
export function parseRupees(input: string): Paise | null {
  const clean = input.replace(/[₹,\s]/g, "");
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!m) return null;
  return paise(Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0));
}

/** Paise to an input string: 350 → "3.50", 150000 → "1500". */
export function toInput(p: Paise): string {
  const whole = Math.trunc(p / 100);
  const frac = p % 100;
  return frac ? `${whole}.${String(frac).padStart(2, "0")}` : String(whole);
}

export type FieldKey = "perSqFt" | "fixedLevy" | "flatRate" | "sinkingFund" | "graceDays" | "lateFeeAnnualPct";

/** Sample limits that catch typing mistakes. They are not legal limits. */
export const LIMITS: Record<FieldKey, { min: number; max: number }> = {
  perSqFt: { min: 1, max: rupees(50) },
  fixedLevy: { min: 0, max: rupees(20_000) },
  flatRate: { min: rupees(500), max: rupees(50_000) },
  sinkingFund: { min: 0, max: rupees(10_000) },
  graceDays: { min: 0, max: 30 },
  lateFeeAnnualPct: { min: 0, max: 24 },
};

export function sameFormula(a: Formula, b: Formula) {
  return (Object.keys(a) as (keyof Formula)[]).every((k) => a[k] === b[k]);
}

/** Changes to the fixed levy or sinking fund need the general body's ratification (sample rule: check the bye-laws). */
export function needsGeneralBody(from: Formula, to: Formula) {
  return from.fixedLevy !== to.fixedLevy || from.sinkingFund !== to.sinkingFund || from.flatRate !== to.flatRate || from.method !== to.method;
}

/** The first bill a change approved now can apply to: the December run is already drafted. */
export const NEXT_CYCLE = { label: "January 2027 bill", date: "2027-01-01" };
