/**
 * Tax and filings (workflow 4). Everything here is a DRAFT for the prototype:
 * sections, rates, thresholds and due dates must be confirmed by a CA before use.
 */
import { flatMix, monthlyFor, savedFormula } from "./billing";
import { Paise, paise, sumPaise } from "./format";
import { tdsDeductedIn, tdsLinesIn } from "./vendors";

/** The review history behind each filing, from the Steward team and the CA. */
export type FilingTrail = {
  preparedBy: string;
  preparedOn: string;
  basis: string;
  ca: { status: "approved" | "in-review"; on?: string; comments: { who: string; date: string; text: string }[] };
  /** Committee sign-off is needed when the filing pays money out of the society's account. */
  needsSignoff: boolean;
  workingPapers: string[];
};

export const filingTrails: Record<string, FilingTrail> = {
  "f-tds-nov": {
    preparedBy: "Kavya (Steward accountant)", preparedOn: "2026-12-02", needsSignoff: true,
    basis: "TDS deducted on vendor payments made in November, worked out on the value before GST.",
    ca: { status: "approved", on: "2026-12-03", comments: [{ who: "CA Suresh Rao", date: "2026-12-03", text: "Sections and rates checked against each vendor's PAN type. Fine to deposit." }] },
    workingPapers: ["TDS working, November 2026", "Challan 281 (draft)"],
  },
  "f-epf-nov": {
    preparedBy: "Kavya (Steward accountant)", preparedOn: "2026-12-03", needsSignoff: true,
    basis: "Employer and employee contributions for 14 staff on the society's payroll, from November attendance.",
    ca: { status: "approved", on: "2026-12-04", comments: [] },
    workingPapers: ["ECR file, November 2026", "Attendance register, November 2026"],
  },
  "f-pt-nov": {
    preparedBy: "Kavya (Steward accountant)", preparedOn: "2026-12-04", needsSignoff: true,
    basis: "Professional tax deducted from November salaries at the Karnataka slab rates.",
    ca: { status: "in-review", comments: [] },
    workingPapers: ["PT working, November 2026"],
  },
  "f-gstr1-nov": {
    preparedBy: "CA Suresh Rao", preparedOn: "2026-12-04", needsSignoff: false,
    basis: "Statement of the society's taxable supplies in November. No payment is made with this return.",
    ca: { status: "in-review", comments: [{ who: "CA Suresh Rao", date: "2026-12-04", text: "Waiting on the decision about GST on maintenance above ₹7,500 before finalising." }] },
    workingPapers: ["GSTR-1 working, November 2026"],
  },
  "f-gstr3b-nov": {
    preparedBy: "CA Suresh Rao", preparedOn: "2026-12-04", needsSignoff: true,
    basis: "Summary return with tax payable after input tax credit. Prepared once GSTR-1 is final.",
    ca: { status: "in-review", comments: [] },
    workingPapers: [],
  },
  "f-tds-q3": {
    preparedBy: "Kavya (Steward accountant)", preparedOn: "2026-12-01", needsSignoff: false,
    basis: "Quarterly statement of TDS deducted from October to December, with each vendor's PAN.",
    ca: { status: "in-review", comments: [] },
    workingPapers: [],
  },
};

export const defaultTrail = (filedOn?: string): FilingTrail => ({
  preparedBy: "Kavya (Steward accountant)", preparedOn: filedOn ?? "", needsSignoff: false, basis: "", workingPapers: [],
  ca: { status: "approved", on: filedOn, comments: [] },
});

// ---------------------------------------------------------------- TDS by month

const FY_MONTHS = ["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
const MONTH_NAME: Record<string, string> = { "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec" };

export const monthLabel = (ym: string) => `${MONTH_NAME[ym.slice(5)]} ${ym.slice(0, 4)}`;
/** TDS deducted in a month is deposited by the 7th of the next month (draft rule). */
export const depositDue = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, "0")}-07`;
};

export const tdsMonths = FY_MONTHS.map((ym) => ({ ym, label: monthLabel(ym), deducted: tdsDeductedIn(ym), lines: tdsLinesIn(ym).length, due: depositDue(ym) }));

export const TDS_QUARTERS = [
  { q: "Q1", label: "Apr to Jun", months: ["2026-04", "2026-05", "2026-06"], due: "2026-07-31", filedOn: "2026-07-28", form16a: true },
  { q: "Q2", label: "Jul to Sep", months: ["2026-07", "2026-08", "2026-09"], due: "2026-10-31", filedOn: "2026-10-29", form16a: true },
  { q: "Q3", label: "Oct to Dec", months: ["2026-10", "2026-11", "2026-12"], due: "2027-01-31", filedOn: undefined, form16a: false },
].map((q) => ({ ...q, deducted: sumPaise(q.months.map((m) => tdsDeductedIn(m))) }));

// ---------------------------------------------------------------- TDS savings (proof of savings, workflow 7)

/**
 * Baseline: how late the society was last year, before Steward. Sample figures; in the product they come
 * from last year's challans and Form 26Q acknowledgements held in the vault, and the founder sets the method.
 */
export const TDS_BASELINE = {
  fy: "FY 2025-26",
  /** Quarterly returns were filed this many days after the due date, on average. */
  returnDaysLate: 45,
  /** Months of interest paid on each deposit, on average (part of a month counts as a month). */
  interestMonths: 2,
};
/** DRAFT rules for the CA to confirm: late-return fee per day, capped at the quarter's TDS; interest per month on late deposits. */
export const TDS_LATE_FEE_PER_DAY: Paise = paise(200_00);
export const TDS_INTEREST_BP_PER_MONTH = 150;

/**
 * What last year's delays would have cost on this year's TDS, counting only what was done on time this year:
 * monthly deposits from April to October and the quarterly returns already filed.
 */
export function tdsSavings() {
  const depositedMonths = tdsMonths.filter((m) => m.ym <= "2026-10");
  const deposited = sumPaise(depositedMonths.map((m) => m.deducted));
  const interest = paise(Math.round((deposited * TDS_INTEREST_BP_PER_MONTH * TDS_BASELINE.interestMonths) / 10_000 / 100) * 100);
  const fees = TDS_QUARTERS.filter((q) => q.filedOn && q.filedOn <= q.due).map((q) => ({
    q: q.q,
    tds: q.deducted,
    fee: paise(Math.min(TDS_LATE_FEE_PER_DAY * TDS_BASELINE.returnDaysLate, q.deducted)),
  }));
  const total = paise(interest + sumPaise(fees.map((f) => f.fee)));
  return { deposited, depositCount: depositedMonths.filter((m) => m.deducted > 0).length, interest, fees, total };
}

// ---------------------------------------------------------------- GST on maintenance (draft analysis for the CA)

/** DRAFT: maintenance above ₹7,500 per member per month may attract GST on the whole amount once turnover passes ₹20 lakh a year. */
export const GST_MAINTENANCE_LIMIT: Paise = paise(7_500_00);
export const GST_TURNOVER_LIMIT: Paise = paise(20_00_000_00);

export function gstMaintenanceAnalysis() {
  const rows = flatMix.map(({ sqft, count }) => ({ sqft, count, monthly: monthlyFor(savedFormula, sqft) }));
  const above = rows.filter((r) => r.monthly > GST_MAINTENANCE_LIMIT);
  const aboveFlats = above.reduce((n, r) => n + r.count, 0);
  const aboveMonthly = sumPaise(above.map((r) => paise(r.monthly * r.count)));
  const annualTurnover = paise(sumPaise(rows.map((r) => paise(r.monthly * r.count))) * 12);
  /** What 18% on those bills would be, for the CA to weigh. Not a computed tax. */
  const illustrative = paise(Math.round((aboveMonthly * 18) / 100));
  return { rows, above, aboveFlats, aboveMonthly, annualTurnover, illustrative, totalFlats: rows.reduce((n, r) => n + r.count, 0) };
}

export const SOCIETY_GSTIN = "29AAATL3200K1ZQ";
