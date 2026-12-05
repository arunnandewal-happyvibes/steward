/**
 * Dues, flat ledgers and ageing for the prototype.
 *
 * Each overdue flat is described by its size, the month its oldest unpaid bill
 * belongs to, and what it still owes. The ledger (monthly bills from April,
 * receipts, part payments) is generated from that, and every total on the dues,
 * ledger and home screens is computed from these ledgers. Nothing is typed in twice.
 *
 * Rules used (sample, to be confirmed against the society's bye-laws):
 * - Bills are raised on the 1st and due on the 20th of each month.
 * - Payments settle the oldest bill first.
 * - A flat sits in the ageing bucket of its oldest unpaid bill, counted from that bill's due date.
 */
import { daysBetween, Paise, paise, rupees, sumPaise } from "./format";
import { maintenanceFor, society, TODAY } from "./sample-data";

export type Channel = "WhatsApp" | "Email" | "SMS" | "Post";

export type DuesSeed = {
  flat: string;
  resident: string;
  sqft: number;
  /** Set when the resident is a tenant: the owner's name. */
  owner?: string;
  /** Month of the oldest unpaid bill, 1–12 (FY 2026-27 bills run from April). */
  oldestMonth: number;
  owed: Paise;
  channel: Channel;
  lastReminder?: { date: string; what: string };
  disputed?: string;
};

/** Bills raised so far this financial year: April to November 2026 (the December run is still a draft). */
const BILLED_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11];
const YEAR = 2026;

const auto = { date: "2026-11-21", what: "Automatic reminder" };

export const duesSeeds: DuesSeed[] = [
  // 90+ days
  { flat: "B-702", resident: "Harish Kulkarni", sqft: 1000, oldestMonth: 8, owed: rupees(16_000), channel: "Post", lastReminder: { date: "2026-11-15", what: "Formal notice sent" } },
  // 61–90 days
  { flat: "A-305", resident: "Ananya Sen", sqft: 1000, oldestMonth: 9, owed: rupees(12_000), channel: "Email", lastReminder: { date: "2026-11-20", what: "Demand note" } },
  { flat: "C-1103", resident: "Farhan Qureshi", sqft: 800, oldestMonth: 9, owed: rupees(12_900), channel: "WhatsApp", lastReminder: { date: "2026-11-18", what: "Reminder" }, disputed: "Disputes the September water charge. Committee review on 12 Dec." },
  { flat: "D-904", resident: "Lakshmi Pillai", owner: "R. Pillai", sqft: 800, oldestMonth: 9, owed: rupees(9_100), channel: "WhatsApp", lastReminder: { date: "2026-11-25", what: "Reminder" } },
  // 31–60 days
  { flat: "B-402", resident: "Sunita Rao", sqft: 2400, oldestMonth: 10, owed: rupees(19_800), channel: "WhatsApp", lastReminder: { date: "2026-11-28", what: "Reminder, delivered" } },
  { flat: "D-702", resident: "Praveen Kumar", owner: "V. Sridhar", sqft: 2000, oldestMonth: 10, owed: rupees(17_000), channel: "SMS", lastReminder: { date: "2026-12-01", what: "Reminder, delivered" } },
  { flat: "A-210", resident: "Nikhil Joshi", sqft: 1200, oldestMonth: 10, owed: rupees(11_400), channel: "WhatsApp", lastReminder: { date: "2026-11-28", what: "Reminder, read" } },
  { flat: "C-507", resident: "Geeta Bhat", owner: "S. Bhat", sqft: 1450, oldestMonth: 10, owed: rupees(13_150), channel: "Email", lastReminder: { date: "2026-11-28", what: "Reminder" } },
  { flat: "B-1006", resident: "Arjun Reddy", sqft: 1450, oldestMonth: 10, owed: rupees(13_150), channel: "WhatsApp", lastReminder: { date: "2026-11-28", what: "Reminder, read" } },
  { flat: "E-501", resident: "Rajesh Gowda", sqft: 800, oldestMonth: 10, owed: rupees(7_500), channel: "WhatsApp", lastReminder: { date: "2026-12-04", what: "Reminder, link opened" } },
  // 0–30 days
  { flat: "C-303", resident: "Rajesh Kumar", sqft: 2600, oldestMonth: 11, owed: rupees(10_600), channel: "WhatsApp", lastReminder: auto },
  { flat: "E-203", resident: "Amit Sharma", sqft: 2100, oldestMonth: 11, owed: rupees(8_850), channel: "WhatsApp", lastReminder: auto },
  { flat: "A-601", resident: "Rohit Sharma", sqft: 2100, oldestMonth: 11, owed: rupees(8_850), channel: "Email", lastReminder: auto },
  { flat: "D-1102", resident: "Kiran Shetty", sqft: 3800, oldestMonth: 11, owed: rupees(14_800), channel: "Email", lastReminder: auto },
  { flat: "D-1501", resident: "Anil Kapoor", sqft: 3800, oldestMonth: 11, owed: rupees(14_800), channel: "WhatsApp", lastReminder: auto },
  { flat: "D-1402", resident: "Priya Venkatesh", owner: "M. Venkatesh", sqft: 3800, oldestMonth: 11, owed: rupees(14_800), channel: "WhatsApp", lastReminder: auto },
  { flat: "D-1601", resident: "Sameer Malhotra", sqft: 3800, oldestMonth: 11, owed: rupees(14_800), channel: "Email", lastReminder: auto },
  { flat: "C-1201", resident: "Divya Menon", sqft: 3500, oldestMonth: 11, owed: rupees(13_750), channel: "WhatsApp", lastReminder: auto },
  { flat: "C-1302", resident: "Rohan Das", sqft: 3500, oldestMonth: 11, owed: rupees(13_750), channel: "WhatsApp", lastReminder: auto },
  { flat: "B-1201", resident: "Swati Kulkarni", sqft: 3200, oldestMonth: 11, owed: rupees(12_700), channel: "Email", lastReminder: auto },
  { flat: "B-1302", resident: "Manoj Pai", sqft: 3200, oldestMonth: 11, owed: rupees(12_700), channel: "WhatsApp", lastReminder: auto },
  { flat: "A-1101", resident: "Neha Agarwal", owner: "P. Agarwal", sqft: 3200, oldestMonth: 11, owed: rupees(12_700), channel: "WhatsApp", lastReminder: auto },
  { flat: "A-902", resident: "Vivek Hegde", sqft: 3000, oldestMonth: 11, owed: rupees(12_000), channel: "Email", lastReminder: auto },
  { flat: "B-901", resident: "Pooja Iyengar", sqft: 3000, oldestMonth: 11, owed: rupees(12_000), channel: "WhatsApp", lastReminder: auto },
  { flat: "C-702", resident: "Siddharth Rao", sqft: 2600, oldestMonth: 11, owed: rupees(10_600), channel: "WhatsApp", lastReminder: auto },
  { flat: "E-702", resident: "Anjali Murthy", sqft: 2600, oldestMonth: 11, owed: rupees(10_600), channel: "Email", lastReminder: auto },
  { flat: "F-202", resident: "Karthik Raman", sqft: 1200, oldestMonth: 11, owed: rupees(5_700), channel: "SMS" },
  { flat: "E-404", resident: "Suresh Babu", sqft: 2000, oldestMonth: 11, owed: rupees(6_000), channel: "WhatsApp", lastReminder: auto },
];

/** Total demand raised for the current collection cycle (billed amount plus arrears carried in). */
export const cycleDemand: Paise = rupees(38_00_000);

/** A payment matched in bank reconciliation and applied to a flat. */
export type AppliedPayment = { flat: string; amount: Paise; date: string; ref: string; mode: string };

export type LedgerEntry = {
  date: string;
  kind: "invoice" | "receipt";
  ref: string;
  label: string;
  detail: string;
  debit: Paise;
  credit: Paise;
  balance: Paise;
};

export type BucketId = "0-30" | "31-60" | "61-90" | "90+";
export const BUCKETS: { id: BucketId; label: string; stage: string }[] = [
  { id: "0-30", label: "0–30 days", stage: "Current cycle" },
  { id: "31-60", label: "31–60 days", stage: "Follow up" },
  { id: "61-90", label: "61–90 days", stage: "Formal notice" },
  { id: "90+", label: "90+ days", stage: "Escalate" },
];

export type FlatDues = DuesSeed & {
  monthly: Paise;
  ledger: LedgerEntry[];
  outstanding: Paise;
  billedThisYear: Paise;
  paidThisYear: Paise;
  billsPaid: number;
  oldestDue?: string;
  daysOverdue: number;
  bucket?: BucketId;
  /** Average days before the due date that full payments arrived (negative means late). */
  avgDaysEarly?: number;
  phone: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (m: number, d: number) => `${YEAR}-${pad(m)}-${pad(d)}`;
const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Small stable number from a flat code, so generated dates and references never change between visits. */
function seedOf(flat: string): number {
  let h = 7;
  for (const ch of flat) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return h;
}

function bucketFor(days: number): BucketId {
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}

export function buildFlat(seed: DuesSeed, applied: AppliedPayment[]): FlatDues {
  const monthly = maintenanceFor(seed.sqft);
  const s = seedOf(seed.flat);
  const code = seed.flat.replace("-", "");
  const mode = s % 2 ? "UPI" : "NEFT";

  type Raw = Omit<LedgerEntry, "balance">;
  const raw: Raw[] = [];
  for (const m of BILLED_MONTHS) {
    raw.push({ date: iso(m, 1), kind: "invoice", ref: `INV-${YEAR}-${pad(m)}-${code}`, label: `${MONTH_NAMES[m]} maintenance`, detail: `Due ${pad(20)} ${MONTH_NAMES[m]} ${YEAR}`, debit: monthly, credit: paise(0) });
  }
  // Bills before the oldest unpaid month were paid in full, before their due date.
  for (const m of BILLED_MONTHS.filter((m) => m < seed.oldestMonth)) {
    const day = 5 + ((s + m * 3) % 13);
    raw.push({ date: iso(m, day), kind: "receipt", ref: `${mode}-${(s * 7919 + m * 104729) % 1_000_000}`, label: `Payment via ${mode}`, detail: `${MONTH_NAMES[m]} bill, matched automatically`, debit: paise(0), credit: monthly });
  }
  // A part payment covers whatever the flat no longer owes from the unpaid months.
  const unpaidMonths = BILLED_MONTHS.filter((m) => m >= seed.oldestMonth).length;
  const partPaid = paise(monthly * unpaidMonths - seed.owed);
  if (partPaid < 0 || partPaid >= monthly) throw new Error(`Sample data for ${seed.flat} does not fit its oldest unpaid month`);
  if (partPaid > 0) {
    raw.push({ date: iso(seed.oldestMonth, 25), kind: "receipt", ref: `${mode}-${(s * 31337) % 1_000_000}`, label: `Part payment via ${mode}`, detail: `Towards the ${MONTH_NAMES[seed.oldestMonth]} bill`, debit: paise(0), credit: partPaid });
  }
  for (const p of applied) {
    raw.push({ date: p.date, kind: "receipt", ref: p.ref, label: `Payment via ${p.mode}`, detail: "Matched in bank reconciliation", debit: paise(0), credit: p.amount });
  }

  raw.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === "invoice" ? -1 : 1));
  let balance = 0;
  const ledger: LedgerEntry[] = raw.map((e) => {
    balance += e.debit - e.credit;
    return { ...e, balance: paise(balance) };
  });

  const billedThisYear = sumPaise(raw.map((e) => e.debit));
  const paidThisYear = sumPaise(raw.map((e) => e.credit));
  const outstanding = paise(Math.max(0, billedThisYear - paidThisYear));

  // Settle bills oldest first to find the oldest one still unpaid.
  let credit: number = paidThisYear;
  let oldestDue: string | undefined;
  for (const m of BILLED_MONTHS) {
    if (credit >= monthly) credit -= monthly;
    else {
      oldestDue = iso(m, 20);
      break;
    }
  }
  const daysOverdue = oldestDue && outstanding > 0 ? daysBetween(oldestDue, TODAY) : 0;

  const onTime = BILLED_MONTHS.filter((m) => m < seed.oldestMonth).map((m) => 20 - (5 + ((s + m * 3) % 13)));
  const avgDaysEarly = onTime.length ? Math.round(onTime.reduce((a, b) => a + b, 0) / onTime.length) : undefined;

  return {
    ...seed,
    monthly,
    ledger,
    outstanding,
    billedThisYear,
    paidThisYear,
    billsPaid: Math.floor(paidThisYear / monthly),
    oldestDue: outstanding > 0 ? oldestDue : undefined,
    daysOverdue,
    bucket: outstanding > 0 && oldestDue ? bucketFor(daysOverdue) : undefined,
    avgDaysEarly,
    phone: `+91 98••• ••${String(100 + (s % 900)).slice(-3)}`,
  };
}

export function summarise(flats: FlatDues[]) {
  const overdue = flats.filter((f) => f.outstanding > 0).sort((a, b) => b.daysOverdue - a.daysOverdue || b.outstanding - a.outstanding);
  const total = sumPaise(overdue.map((f) => f.outstanding));
  const buckets = BUCKETS.map((b) => {
    const inBucket = overdue.filter((f) => f.bucket === b.id);
    return { ...b, amount: sumPaise(inBucket.map((f) => f.outstanding)), flats: inBucket.length, names: inBucket.map((f) => f.flat) };
  });
  return {
    overdue,
    total,
    buckets,
    collected: paise(cycleDemand - total),
    flatsPaid: society.flats - overdue.length,
  };
}

/** Sample committee notes on a flat's account. */
export const seedNotes: Record<string, { who: string; date: string; text: string }[]> = {
  "B-402": [
    { who: "Kavya (Steward accountant)", date: "2026-12-02", text: "Spoke to the resident about the balance. She is travelling until 18 Dec and will pay in full by NEFT before 20 Dec." },
    { who: "Arun Menon (Treasurer)", date: "2026-11-20", text: "Late fee applies as per the standard policy. Request for a waiver declined to keep parity across Tower B." },
  ],
  "B-702": [
    { who: "Rahul Deshpande (Secretary)", date: "2026-11-15", text: "Formal notice sent by registered post. No response yet." },
  ],
  "C-1103": [
    { who: "Kavya (Steward accountant)", date: "2026-11-30", text: "Resident disputes the September water charge. Meter photos requested from Imran for the committee review." },
  ],
};
