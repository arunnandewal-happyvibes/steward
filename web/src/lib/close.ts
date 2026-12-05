/**
 * Month-end close and the committee's one-page report (workflow 5), and the annual audit pack (workflow 6).
 * Receipts and payments are a cash summary for the month. Vendor payments and TDS come from the
 * payment records; the other lines are sample figures for Lakeview Residency.
 */
import { unmatchedCredits } from "./bank";
import { Paise, rupees, sumPaise } from "./format";
import { filings } from "./sample-data";
import { payments, tdsDeductedIn, vendorById, proposedTds } from "./vendors";

export const CLOSE = {
  period: "2026-11",
  label: "November 2026",
  monthEnd: "2026-11-30",
  /** Fifth working day of December. */
  due: "2026-12-07",
  openingBalance: rupees(48_62_310),
};

export type Line = { label: string; amount: Paise; source?: string };

export const receiptLines: Line[] = [
  { label: "Maintenance collected", amount: rupees(33_62_800), source: "receipts posted to flat ledgers" },
  { label: "Late fees", amount: rupees(18_450) },
  { label: "Clubhouse and hall bookings", amount: rupees(24_000) },
  { label: "Interest on fixed deposits", amount: rupees(38_750) },
];

/** Vendor payments made in the month, net of TDS, grouped by budget head. */
function vendorLines(ym: string): Line[] {
  const heads = new Map<string, Paise>();
  for (const p of payments.filter((x) => x.paidOn.startsWith(ym))) {
    const v = vendorById(p.vendorId)!;
    heads.set(v.budgetHead, ((heads.get(v.budgetHead) ?? 0) + p.amount - proposedTds(v, p.amount)) as Paise);
  }
  return [...heads.entries()].map(([head, amount]) => ({ label: `${head} (vendor, net of TDS)`, amount, source: "paid vendor bills" }));
}

export const paymentLines: Line[] = [
  ...vendorLines(CLOSE.period),
  { label: "Electricity, BESCOM", amount: rupees(3_86_200) },
  { label: "Water, BWSSB and tankers", amount: rupees(62_400) },
  { label: "Staff salaries, 14 staff (net)", amount: rupees(1_84_000) },
  { label: "TDS deposited for October", amount: tdsDeductedIn("2026-10"), source: "the TDS register" },
  { label: "EPF and ESIC for October", amount: rupees(42_500) },
  { label: "Professional tax for October", amount: rupees(2_800) },
  { label: "Small repairs (petty cash)", amount: rupees(8_640) },
  { label: "Moved to fixed deposit (approved at the October meeting)", amount: rupees(22_00_000) },
];

/** Bank credits dated in the month that are not yet assigned in the books. */
export const monthCredits = unmatchedCredits.filter((u) => u.date <= CLOSE.monthEnd && u.date.startsWith(CLOSE.period));

export const receiptsBase = sumPaise(receiptLines.map((l) => l.amount));
export const paymentsTotal = sumPaise(paymentLines.map((l) => l.amount));
/** Closing balance on the bank statement at month end: every credit is in it, assigned or not. */
export const statementClosing = (CLOSE.openingBalance + receiptsBase + sumPaise(monthCredits.map((u) => u.amount)) - paymentsTotal) as Paise;

/** Filings that fell due in the month, and whether each was filed on time. */
export const monthFilings = filings.filter((f) => f.due.startsWith(CLOSE.period));

export type CloseStep = { id: string; title: string; who: string; when?: string; note?: string };

/** Steps the Steward team has already completed for the November close. */
export const doneSteps: CloseStep[] = [
  { id: "ledgers", title: "Collections posted to flat ledgers", who: "Kavya (Steward accountant)", when: "2026-12-02", note: "Every receipt up to 30 Nov is on a flat ledger." },
  { id: "bills", title: "November vendor bills recorded", who: "Kavya (Steward accountant)", when: "2026-12-04", note: "Bills not yet approved are shown as payables, not as payments." },
  { id: "tds", title: "TDS on November payments worked out", who: "Kavya, checked by CA Suresh Rao", when: "2026-12-03" },
  { id: "tb", title: "Trial balance balanced", who: "Kavya (Steward accountant)", when: "2026-12-04" },
  { id: "ca", title: "Draft report reviewed by the CA", who: "CA Suresh Rao", when: "2026-12-04", note: "No changes, subject to the bank credits below being assigned." },
];

// ---------------------------------------------------------------- annual audit pack

export type AuditStatus = "ready" | "progress" | "decision" | "later";
export type AuditItem = { id: string; title: string; detail: string; owner: string; status: AuditStatus; href?: string };

export const auditor = { firm: "Kulkarni & Co., Chartered Accountants", appointed: "Appointed at the AGM on 18 Jan 2026 for FY 2026-27" };

export const lastYear = {
  fy: "FY 2025-26",
  items: [
    { title: "Audited accounts and auditor’s report", detail: "Signed by Kulkarni & Co. on 28 Aug 2026", proof: "Audit report (sample)" },
    { title: "Accounts adopted by the general body", detail: "Special general meeting, 20 Sep 2026", proof: "Minutes (sample)" },
    { title: "Registrar annual return", detail: "Filed 30 Sep 2026 with the audited balance sheet", proof: "Registrar acknowledgement" },
    { title: "Income-tax return", detail: "Filed 29 Oct 2026", proof: "ITR acknowledgement (sample)" },
  ],
};

export const AUDIT_STATUS_LABEL: Record<AuditStatus, string> = {
  ready: "Ready",
  progress: "In progress",
  decision: "Needs a decision",
  later: "After year end",
};

/** Months of FY 2026-27 closed before the prototype's "today" (April to October). */
export const CLOSED_BEFORE = ["2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];
