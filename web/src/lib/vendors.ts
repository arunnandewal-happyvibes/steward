/**
 * Vendors, contracts and paid bills (workflow 3). Sample data for Amberwood Enclave.
 * Paid-this-year totals are computed from the payment records below, never typed in.
 *
 * TDS sections and rates here are DRAFTS for the prototype, not confirmed by a CA.
 */
import { Paise, paise, rupees, sumPaise } from "./format";

export type TdsRule = { section: string; rateBp: number; basis: string } | { section: null; basis: string };

export type Vendor = {
  id: string;
  name: string;
  category: string;
  budgetHead: string;
  /** Registered for GST, with the rate charged on its invoices. 0 means not registered. */
  gstRate: 0 | 18;
  gstin?: string;
  pan: string;
  tds: TdsRule;
  bank: { name: string; last4: string; ifsc: string; verifiedOn: string; verifiedBy: string };
  contract?: { ref: string; start: string; end: string; amount: Paise; per: "month" | "quarter"; terms: string };
  contact: { name: string; phone: string };
  onboardedOn: string;
  /** New vendors cannot be paid until an office-bearer approves them with a step-up check. */
  status: "active" | "new";
  documents: { name: string; date: string }[];
  note?: string;
};

export type Payment = { vendorId: string; invoice: string; item: string; paidOn: string; amount: Paise };

const c194_2: TdsRule = { section: "194C", rateBp: 200, basis: "Contractor, company or firm" };
const c194_1: TdsRule = { section: "194C", rateBp: 100, basis: "Contractor, individual proprietor" };

export const vendors: Vendor[] = [
  {
    id: "secureguard", name: "SecureGuard Services", category: "Security", budgetHead: "Security", gstRate: 18, gstin: "29AAKCS4417M1Z2", pan: "AAKCS4417M", tds: c194_2,
    bank: { name: "HDFC Bank", last4: "4417", ifsc: "HDFC0001207", verifiedOn: "2026-04-02", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "SG/LR/2026-27", start: "2026-04-01", end: "2027-03-31", amount: rupees(1_18_000), per: "month", terms: "16 guards and a supervisor, 24×7, three shifts" },
    contact: { name: "Ravi Shankar", phone: "+91 98••• ••210" }, onboardedOn: "2023-03-18", status: "active",
    documents: [{ name: "Service contract 2026-27 (signed)", date: "2026-03-28" }, { name: "GST registration certificate", date: "2023-03-18" }, { name: "PAN card", date: "2023-03-18" }, { name: "Cancelled cheque", date: "2026-04-02" }, { name: "PSARA licence", date: "2026-01-10" }],
  },
  {
    id: "greenleaf", name: "GreenLeaf Landscaping", category: "Gardening", budgetHead: "Gardening", gstRate: 0, pan: "BQRPM6621L", tds: c194_1,
    bank: { name: "Canara Bank", last4: "6621", ifsc: "CNRB0002714", verifiedOn: "2025-02-11", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "GL/LR/2025", start: "2025-02-01", end: "2027-01-31", amount: rupees(42_500), per: "month", terms: "Lawns, hedges and planters, 4 gardeners, 6 days a week" },
    contact: { name: "Manjunath P", phone: "+91 99••• ••482" }, onboardedOn: "2025-02-01", status: "active",
    documents: [{ name: "Service contract 2025-27 (signed)", date: "2025-01-24" }, { name: "PAN card", date: "2025-02-01" }, { name: "Cancelled cheque", date: "2025-02-11" }, { name: "Declaration: not registered for GST", date: "2025-02-01" }],
    note: "Contract ends 31 Jan 2027. Renewal quotes are due before the committee's January meeting.",
  },
  {
    id: "aquapure", name: "Aqua Pure STP Solutions", category: "STP and water", budgetHead: "STP and water", gstRate: 18, gstin: "29AAPFA2211Q1ZK", pan: "AAPFA2211Q", tds: c194_2,
    bank: { name: "ICICI Bank", last4: "2211", ifsc: "ICIC0000614", verifiedOn: "2024-07-05", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "AP/LR/2024", start: "2024-07-01", end: "2027-06-30", amount: rupees(36_000), per: "month", terms: "Operation of the 400 KLD STP, chemicals and monthly lab tests" },
    contact: { name: "Shilpa Rao", phone: "+91 90••• ••105" }, onboardedOn: "2024-07-01", status: "active",
    documents: [{ name: "Service contract 2024-27 (signed)", date: "2024-06-20" }, { name: "GST registration certificate", date: "2024-07-01" }, { name: "PAN card", date: "2024-07-01" }, { name: "Cancelled cheque", date: "2024-07-05" }, { name: "KSPCB consent to operate", date: "2026-05-14" }],
  },
  {
    id: "verticor", name: "Verticor Lifts", category: "Lift maintenance", budgetHead: "Lift and elevator", gstRate: 18, gstin: "29AAACV1203B1ZP", pan: "AAACV1203B", tds: c194_2,
    bank: { name: "Citibank", last4: "0198", ifsc: "CITI0100000", verifiedOn: "2022-10-01", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "OT-AMC-LR-0881", start: "2025-10-01", end: "2027-09-30", amount: rupees(1_45_000), per: "quarter", terms: "Comprehensive AMC for 9 lifts in Towers A, B and C, billed quarterly" },
    contact: { name: "Service desk", phone: "+91 80••• ••300" }, onboardedOn: "2022-10-01", status: "active",
    documents: [{ name: "Comprehensive AMC 2025-27 (signed)", date: "2025-09-22" }, { name: "GST registration certificate", date: "2022-10-01" }, { name: "PAN card", date: "2022-10-01" }, { name: "Lift licence renewals (9)", date: "2026-06-30" }],
    note: "Invoice VT-9821 was sent again on 02 Dec 2026 after it had been paid in October. Kavya stopped it before it reached an approver.",
  },
  {
    id: "hydrotech", name: "HydroTech Membranes", category: "STP equipment", budgetHead: "Capital expense", gstRate: 18, gstin: "29AAGCH0412F1ZS", pan: "AAGCH0412F", tds: { section: null, basis: "Purchase of goods" },
    bank: { name: "Axis Bank", last4: "0412", ifsc: "UTIB0000880", verifiedOn: "2026-11-21", verifiedBy: "Kavya (Steward accountant)" },
    contact: { name: "Arvind K", phone: "+91 97••• ••733" }, onboardedOn: "2026-11-21", status: "active",
    documents: [{ name: "Purchase order PO-2026-912", date: "2026-11-24" }, { name: "Three quotes and comparison", date: "2026-11-20" }, { name: "GST registration certificate", date: "2026-11-21" }, { name: "Cancelled cheque", date: "2026-11-21" }],
  },
  {
    id: "cleancrest", name: "CleanCrest Housekeeping", category: "Housekeeping", budgetHead: "Housekeeping", gstRate: 18, gstin: "29AAICC1130H1ZD", pan: "AAICC1130H", tds: c194_2,
    bank: { name: "State Bank of India", last4: "8830", ifsc: "SBIN0040212", verifiedOn: "2025-06-03", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "CC/LR/2025-27", start: "2025-06-01", end: "2027-05-31", amount: rupees(46_800), per: "month", terms: "12 housekeeping staff for common areas, two shifts" },
    contact: { name: "Farida Begum", phone: "+91 96••• ••917" }, onboardedOn: "2025-06-01", status: "active",
    documents: [{ name: "Service contract 2025-27 (signed)", date: "2025-05-26" }, { name: "GST registration certificate", date: "2025-06-01" }, { name: "PAN card", date: "2025-06-01" }, { name: "Cancelled cheque (current account)", date: "2025-06-03" }, { name: "Bank change request letter", date: "2026-12-03" }],
  },
  {
    id: "brightspark", name: "BrightSpark Electricals", category: "Electrical repairs", budgetHead: "Repairs", gstRate: 0, pan: "CDLPS0770K", tds: c194_1,
    bank: { name: "Karnataka Bank", last4: "0770", ifsc: "KARB0000431", verifiedOn: "2024-01-12", verifiedBy: "Kavya (Steward accountant)" },
    contact: { name: "Suresh Babu", phone: "+91 98••• ••064" }, onboardedOn: "2024-01-12", status: "active",
    documents: [{ name: "Rate card 2026", date: "2026-01-08" }, { name: "PAN card", date: "2024-01-12" }, { name: "Cancelled cheque", date: "2024-01-12" }, { name: "Electrical contractor licence", date: "2025-12-02" }],
    note: "Paid per job against the 2026 rate card. No annual contract.",
  },
  {
    id: "ampwise", name: "Ampwise Power Backup", category: "DG maintenance", budgetHead: "Power backup", gstRate: 18, gstin: "29AAFCA5520R1ZT", pan: "AAFCA5520R", tds: c194_2,
    bank: { name: "HDFC Bank", last4: "5520", ifsc: "HDFC0000053", verifiedOn: "2024-01-20", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "PPB/AMC/LR-24", start: "2024-01-16", end: "2027-01-15", amount: rupees(27_000), per: "quarter", terms: "AMC for two 500 kVA DG sets, quarterly service and load test" },
    contact: { name: "Naveen G", phone: "+91 94••• ••552" }, onboardedOn: "2024-01-16", status: "active",
    documents: [{ name: "AMC 2024-27 (signed)", date: "2024-01-10" }, { name: "GST registration certificate", date: "2024-01-16" }, { name: "PAN card", date: "2024-01-16" }, { name: "Cancelled cheque", date: "2024-01-20" }],
    note: "AMC ends 15 Jan 2027.",
  },
  {
    id: "kaveri", name: "Kaveri Pest Control", category: "Pest control", budgetHead: "Housekeeping", gstRate: 18, gstin: "29AALFK7731N1ZB", pan: "AALFK7731N", tds: c194_2,
    bank: { name: "Bank of Baroda", last4: "7731", ifsc: "BARB0JAYANA", verifiedOn: "2026-12-04", verifiedBy: "Kavya (Steward accountant)" },
    contract: { ref: "Proposed", start: "2027-01-01", end: "2027-12-31", amount: rupees(14_160), per: "quarter", terms: "Quarterly general pest and termite treatment for common areas and basements" },
    contact: { name: "Lokesh R", phone: "+91 91••• ••731" }, onboardedOn: "2026-12-04", status: "new",
    documents: [{ name: "Three quotes and comparison", date: "2026-11-29" }, { name: "GST registration certificate", date: "2026-12-04" }, { name: "PAN card", date: "2026-12-04" }, { name: "Cancelled cheque", date: "2026-12-04" }],
    note: "Lowest of three quotes. Replaces the ad hoc pest-control visits paid from petty cash.",
  },
];

export const vendorById = (id: string) => vendors.find((v) => v.id === id);

/** A pending change to a vendor's bank account. Payments to the vendor are held until an office-bearer approves it. */
export type BankChangeSeed = {
  vendorId: string;
  to: { name: string; last4: string; ifsc: string };
  requested: string;
  loggedBy: string;
  callBack: string;
  reason: string;
};

export const bankChangeSeeds: BankChangeSeed[] = [
  {
    vendorId: "cleancrest",
    to: { name: "Kotak Mahindra Bank", last4: "2290", ifsc: "KKBK0008065" },
    requested: "2026-12-03",
    loggedBy: "Kavya (Steward accountant)",
    callBack: "Imran called Farida Begum on the number on file (not the number in the letter) on 04 Dec 2026, and she confirmed the change.",
    reason: "Vendor letter on company letterhead: moving their salary account to Kotak.",
  },
];

// ---------------------------------------------------------------- payments this financial year

const MONTHS = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];
const monthly = (vendorId: string, prefix: string, start: number, item: string, amount: Paise): Payment[] =>
  MONTHS.map((m, i) => ({ vendorId, invoice: `${prefix}-${start + i}`, item: `${item}, ${m} 2026`, paidOn: `2026-${String(i + 5).padStart(2, "0")}-12`, amount }));

export const payments: Payment[] = [
  ...monthly("secureguard", "INV", 8914, "Security staff", rupees(1_18_000)),
  ...monthly("greenleaf", "GL", 97, "Garden care", rupees(42_500)),
  ...monthly("aquapure", "AP", 2204, "STP maintenance", rupees(36_000)),
  ...monthly("cleancrest", "CC", 1123, "Housekeeping", rupees(46_800)),
  { vendorId: "verticor", invoice: "VT-9620", item: "Lift AMC, Q1", paidOn: "2026-07-14", amount: rupees(1_45_000) },
  { vendorId: "verticor", invoice: "VT-9781", item: "Lift AMC, Q2", paidOn: "2026-10-13", amount: rupees(1_45_000) },
  { vendorId: "verticor", invoice: "VT-9821", item: "Lift repair, Tower B (motor rewinding)", paidOn: "2026-10-13", amount: rupees(58_000) },
  { vendorId: "ampwise", invoice: "APB-3317", item: "DG AMC, Apr to Jun", paidOn: "2026-04-22", amount: rupees(27_000) },
  { vendorId: "ampwise", invoice: "APB-3402", item: "DG AMC, Jul to Sep", paidOn: "2026-07-21", amount: rupees(27_000) },
  { vendorId: "ampwise", invoice: "APB-3488", item: "DG AMC, Oct to Dec", paidOn: "2026-10-20", amount: rupees(27_000) },
  { vendorId: "brightspark", invoice: "BS-061", item: "Clubhouse wiring repair", paidOn: "2026-06-03", amount: rupees(12_600) },
  { vendorId: "brightspark", invoice: "BS-068", item: "Tower C staircase lights", paidOn: "2026-08-19", amount: rupees(9_850) },
  { vendorId: "brightspark", invoice: "BS-072", item: "Gate motor control panel", paidOn: "2026-10-07", amount: rupees(15_200) },
];

export const paymentsFor = (vendorId: string) => payments.filter((p) => p.vendorId === vendorId).sort((a, b) => b.paidOn.localeCompare(a.paidOn));
export const paidThisYear = (vendorId: string): Paise => sumPaise(paymentsFor(vendorId).map((p) => p.amount));

// ---------------------------------------------------------------- tax split (draft)

/** GST inside a GST-inclusive invoice amount, rounded to the paisa. */
export function gstWithin(amount: Paise, rate: 0 | 18): Paise {
  return rate === 0 ? paise(0) : paise(amount - Math.round((amount * 100) / (100 + rate)));
}

/**
 * DRAFT TDS on a bill: rate on the value before GST, rounded to the nearest rupee.
 * The section and rate must be confirmed by the CA before any deduction is made.
 */
export function proposedTds(v: Vendor, amount: Paise): Paise {
  if (!v.tds.section) return paise(0);
  const taxable = amount - gstWithin(amount, v.gstRate);
  return paise(Math.round((taxable * v.tds.rateBp) / 1_000_000) * 100);
}

export function tdsLabel(v: Vendor): string {
  return v.tds.section ? `Section ${v.tds.section} at ${v.tds.rateBp / 100}%` : `No TDS: ${v.tds.basis.toLowerCase()}`;
}

/** Contracts ending within this many days are flagged for renewal. */
export const CONTRACT_WARN_DAYS = 60;

// ---------------------------------------------------------------- TDS register (draft rates)

export type TdsLine = Payment & { vendor: Vendor; section: string | null; rateBp: number; taxable: Paise; tds: Paise };

/** Every vendor payment this year with the TDS deducted on it. Deducted on payment; rates are drafts. */
export const tdsRegister: TdsLine[] = payments
  .map((p) => {
    const v = vendorById(p.vendorId)!;
    return { ...p, vendor: v, section: v.tds.section, rateBp: v.tds.section ? v.tds.rateBp : 0, taxable: paise(p.amount - gstWithin(p.amount, v.gstRate)), tds: proposedTds(v, p.amount) };
  })
  .sort((a, b) => a.paidOn.localeCompare(b.paidOn));

/** TDS deducted on payments made in a month ("2026-11"). Deposited by the 7th of the next month. */
export const tdsLinesIn = (ym: string) => tdsRegister.filter((l) => l.paidOn.startsWith(ym) && l.tds > 0);
export const tdsDeductedIn = (ym: string): Paise => sumPaise(tdsLinesIn(ym).map((l) => l.tds));
