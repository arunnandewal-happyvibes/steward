/**
 * Sample data for the clickable prototype. Amberwood Enclave is fictional.
 * Cast, figures and financial year follow design/screens/README.md.
 * Totals are computed from their parts, never typed in, so a figure on screen
 * can always be traced to the records below (architecture.md 3.1, 3.3).
 */
import { formatINR, Paise, paise, rupees, sumPaise } from "./format";
import { monthlyFor, savedFormula, societyTotals } from "./billing";
import { tdsDeductedIn } from "./vendors";
import { TDS_BASELINE, tdsSavings } from "./tax";

/** The prototype's fixed "today", so days-left counts stay stable while we iterate. */
export const TODAY = "2026-12-05";

export type Role = "treasurer" | "president" | "secretary";

export const society = {
  name: "Amberwood Enclave",
  city: "Bengaluru",
  flats: 320,
  fy: "FY 2026-27",
  bankAccount: "HDFC Main Society A/c",
};

export const people = {
  treasurer: { name: "Arun Menon", role: "Treasurer", initials: "AM" },
  president: { name: "Meera Iyer", role: "President", initials: "MI" },
  secretary: { name: "Rahul Deshpande", role: "Secretary", initials: "RD" },
  ca: { name: "CA Suresh Rao", role: "CA reviewer", initials: "SR" },
  accountant: { name: "Kavya", role: "Steward accountant", initials: "KV" },
  manager: { name: "Imran", role: "On-site manager", initials: "IM" },
} as const;

/** Placeholder: the founder has not set the step-up and second-approver limit yet. */
export const STEP_UP_LIMIT: Paise = rupees(50_000);

// ---------------------------------------------------------------- savings

export type SavingsItem = {
  id: string;
  label: string;
  shortLabel: string;
  category: string;
  amount: Paise;
  date: string;
  title: string;
  whatHappened: string;
  howCaught: string;
  evidence: string;
  /** How the amount is worked out, when it is computed from records and a baseline. */
  method?: string;
  status: string;
};

const tds = tdsSavings();

export const savingsItems: SavingsItem[] = [
  {
    id: "late-filing",
    label: "Late-filing penalties avoided",
    shortLabel: "Late filing",
    category: "GST compliance",
    amount: rupees(84_000),
    date: "2026-10-18",
    title: "GSTR-3B late fee and interest avoided",
    whatHappened: "Input tax credit mismatch found across 4 vendor GST invoices just before the monthly filing deadline of the 20th.",
    howCaught: "GSTR-2B was reconciled against the purchase register 48 hours early, so the vendors corrected their uploads in time.",
    evidence: "GSTN acknowledgement #GST-2983719, filed 18 Oct 2026",
    status: "Filed on time",
  },
  {
    id: "tds-on-time",
    label: "TDS interest and late-return fees avoided",
    shortLabel: "TDS on time",
    category: "Statutory TDS",
    amount: tds.total,
    date: "2026-11-06",
    title: "TDS deposited and returns filed on time, April to October",
    whatHappened: `All ${tds.depositCount} monthly TDS deposits so far (${formatINR(tds.deposited)}) were paid by the 7th of the next month, and the Q1 and Q2 returns were filed before their due dates. In ${TDS_BASELINE.fy} the society filed its TDS returns late and paid interest and late fees.`,
    howCaught: `The compliance calendar set each deadline. CA Suresh Rao reviewed each deposit and Kavya paid each challan before the due date; October’s ${formatINR(tdsDeductedIn("2026-10"))} was paid on 06 Nov.`,
    evidence: `This year’s challans, Form 26Q acknowledgements for Q1 and Q2, and ${TDS_BASELINE.fy} challans as the baseline`,
    method: `What last year’s delays would have cost on this year’s TDS: ${tds.fees.map((f) => `${f.q} late fee ${formatINR(f.fee)}`).join(", ")} (₹200 a day for ${TDS_BASELINE.returnDaysLate} days, capped at the quarter’s TDS), plus ${formatINR(tds.interest)} interest (1.5% a month for ${TDS_BASELINE.interestMonths} months on ${formatINR(tds.deposited)}). Draft rules, for the CA to confirm.`,
    status: "Deposited and filed on time",
  },
  {
    id: "duplicate",
    label: "Duplicate vendor payments caught",
    shortLabel: "Duplicate payments",
    category: "Duplicate invoicing",
    amount: rupees(58_000),
    date: "2026-12-02",
    title: "Duplicate invoice from Verticor Lifts AMC (Q3)",
    whatHappened: "Invoice #VT-9821 for ₹58,000 was uploaded again after it had already been processed in the October batch.",
    howCaught: "Kavya matched the GSTIN and PO-2026-881 against paid bills and stopped it before it reached an approver.",
    evidence: "Invoice trail #VT-9821, vendor credit note",
    status: "Stopped before payment",
  },
  {
    id: "tariff",
    label: "Electricity tariff corrected",
    shortLabel: "Electricity tariff",
    category: "Utility tariff",
    amount: rupees(58_000),
    date: "2026-08-12",
    title: "BESCOM common-area tariff corrected from LT-4 to LT-2",
    whatHappened: "Common-area supply with solar net metering was billed on the commercial LT-4 slab instead of the residential slab.",
    howCaught: "Imran and the CA reviewed unit costs and filed a tariff revision with the single-line diagram. BESCOM issued a refund credit.",
    evidence: "BESCOM reference #E8-BESCOM-REV-441, refund credit",
    status: "Refund credited",
  },
];

export const savingsTotal: Paise = sumPaise(savingsItems.map((s) => s.amount));
export const savingsReview = { reviewer: "CA Suresh Rao", firm: "Suresh Rao & Associates", date: "2026-12-01" };

// ---------------------------------------------------------------- approvals

export type ApprovalSeed = {
  id: string;
  vendorId: string;
  vendor: string;
  item: string;
  detail: string;
  amount: Paise;
  due: string;
  budgetHead: string;
  invoice: string;
  check: string;
  invoiceDate: string;
  /** When the invoice was captured, and by whom. */
  capturedOn: string;
  requestedBy: string;
  /** Set when an office-bearer captured the bill: they cannot then approve it (separation of duties). */
  requestedRole?: Role;
  reviewedBy: string;
  /** Why the amount differs from the contract, if it does. */
  varianceReason?: string;
  /** Office-bearers who approved before the prototype session started. */
  priorApprovals: Role[];
};

export const approvalSeeds: ApprovalSeed[] = [
  { id: "ap-secureguard", vendorId: "secureguard", invoiceDate: "2026-12-01", capturedOn: "2026-12-02", vendor: "SecureGuard Services", item: "November security staff", detail: "16 guards and a supervisor", amount: rupees(1_18_000), due: "2026-12-12", budgetHead: "Security", invoice: "INV-8921", check: "Attendance verified", requestedBy: "Kavya", reviewedBy: "Kavya (Steward accountant)", priorApprovals: ["president"] },
  { id: "ap-greenleaf", vendorId: "greenleaf", invoiceDate: "2026-12-01", capturedOn: "2026-12-02", vendor: "GreenLeaf Landscaping", item: "Monthly garden care", detail: "Lawn trimming and hedge work", amount: rupees(42_500), due: "2026-12-14", budgetHead: "Gardening", invoice: "GL-104", check: "Contract rate OK", requestedBy: "Kavya", reviewedBy: "Kavya (Steward accountant)", priorApprovals: [] },
  { id: "ap-aquapure", vendorId: "aquapure", invoiceDate: "2026-12-02", capturedOn: "2026-12-03", vendor: "Aqua Pure STP Solutions", item: "STP maintenance", detail: "Chemicals and monthly service", amount: rupees(36_000), due: "2026-12-15", budgetHead: "STP and water", invoice: "AP-2211", check: "Lab report OK", requestedBy: "Imran", reviewedBy: "Kavya (Steward accountant)", priorApprovals: [] },
  { id: "ap-verticor", vendorId: "verticor", invoiceDate: "2026-11-28", capturedOn: "2026-12-01", vendor: "Verticor Lifts", item: "Lift AMC renewal, Q3", detail: "Comprehensive maintenance, Towers A, B and C", amount: rupees(1_45_000), due: "2026-12-18", budgetHead: "Lift and elevator", invoice: "VT-9904", check: "Contract rate OK", requestedBy: "Kavya", reviewedBy: "Kavya (Steward accountant)", priorApprovals: [] },
  { id: "ap-hydrotech", vendorId: "hydrotech", invoiceDate: "2026-11-30", capturedOn: "2026-12-01", vendor: "HydroTech Membranes", item: "STP membrane replacement", detail: "Stage-2 ultrafiltration unit", amount: rupees(84_500), due: "2026-12-20", budgetHead: "Capital expense", invoice: "HT-0412", check: "3 quotes compared", requestedBy: "Imran", reviewedBy: "Kavya (Steward accountant)", priorApprovals: ["treasurer"] },
  { id: "ap-cleancrest", vendorId: "cleancrest", invoiceDate: "2026-12-01", capturedOn: "2026-12-03", vendor: "CleanCrest Housekeeping", item: "November housekeeping", detail: "12 staff, common areas", amount: rupees(46_800), due: "2026-12-17", budgetHead: "Housekeeping", invoice: "CC-1130", check: "Attendance verified", requestedBy: "Kavya", reviewedBy: "Kavya (Steward accountant)", priorApprovals: [] },
  { id: "ap-brightspark", vendorId: "brightspark", invoiceDate: "2026-12-03", capturedOn: "2026-12-04", vendor: "BrightSpark Electricals", item: "Basement lighting repair", detail: "Tower B2, 18 fittings", amount: rupees(18_400), due: "2026-12-16", budgetHead: "Repairs", invoice: "BS-077", check: "Ticket #T-2231 closed", requestedBy: "Imran", reviewedBy: "Kavya (Steward accountant)", priorApprovals: [] },
];

/** Bills above the limit need a fresh step-up check and a second office-bearer. */
export const needsStepUp = (amount: Paise) => amount > STEP_UP_LIMIT;
export const approversRequired = (amount: Paise) => (needsStepUp(amount) ? 2 : 1);

// Collections, dues and ageing: see dues.ts and bank.ts. Totals there are computed from per-flat ledgers.

// ---------------------------------------------------------------- compliance

export type FilingStatus = "pending" | "draft" | "approved" | "filed";
export type Filing = {
  id: string;
  name: string;
  form: string;
  due: string;
  owner: string;
  amount?: Paise;
  status: FilingStatus;
  note: string;
  action?: string;
  filedOn?: string;
  proof?: string;
  kind: "tds" | "gst" | "payroll" | "society";
};

/** TDS deposits are computed from the TDS register (vendor payments in that month), never typed in. */
export const filings: Filing[] = [
  { id: "f-tds-nov", name: "TDS payment, Nov 2026", form: "Challan 281, section 194C", due: "2026-12-07", owner: "Kavya", amount: tdsDeductedIn("2026-11"), status: "pending", note: "Deducted from November vendor payments. Challan ready", action: "Review challan", kind: "tds" },
  { id: "f-gstr1-nov", name: "GSTR-1, Nov 2026", form: "Form GSTR-1", due: "2026-12-11", owner: "CA Suresh Rao", status: "draft", note: "Statement of November supplies. No payment with this return", action: "Review draft", kind: "gst" },
  { id: "f-epf-nov", name: "EPF and ESIC, Nov 2026", form: "Electronic challan (ECR)", due: "2026-12-15", owner: "Kavya", amount: rupees(42_500), status: "pending", note: "Attendance verified for 14 staff", action: "View ECR", kind: "payroll" },
  { id: "f-pt-nov", name: "Professional tax, Nov 2026", form: "Karnataka PT", due: "2026-12-20", owner: "Kavya", amount: rupees(2_800), status: "draft", note: "14 staff, deducted from November payroll", kind: "payroll" },
  { id: "f-gstr3b-nov", name: "GSTR-3B, Nov 2026", form: "Form GSTR-3B", due: "2026-12-20", owner: "CA Suresh Rao", status: "draft", note: "Prepared after GSTR-1. The amount payable is set at CA review", kind: "gst" },
  { id: "f-tds-q3", name: "TDS return, Q3", form: "Form 26Q", due: "2027-01-31", owner: "CA Suresh Rao", status: "draft", note: "Collects October to December deductions", kind: "tds" },
  { id: "f-gstr3b-oct", name: "GSTR-3B, Oct 2026", form: "Form GSTR-3B", due: "2026-11-20", owner: "CA Suresh Rao", status: "filed", filedOn: "2026-11-19", proof: "GSTN acknowledgement (sample)", note: "Filed with the CA's working papers", kind: "gst" },
  { id: "f-gstr1-oct", name: "GSTR-1, Oct 2026", form: "Form GSTR-1", due: "2026-11-11", owner: "CA Suresh Rao", status: "filed", filedOn: "2026-11-10", proof: "GSTN acknowledgement (sample)", note: "Statement of October supplies", kind: "gst" },
  { id: "f-tds-oct", name: "TDS payment, Oct 2026", form: "Challan 281, section 194C", due: "2026-11-07", owner: "Kavya", amount: tdsDeductedIn("2026-10"), status: "filed", filedOn: "2026-11-06", proof: "Challan BSR 0210452 (sample)", note: "Deducted from October vendor payments", kind: "tds" },
  { id: "f-tds-q2", name: "TDS return, Q2", form: "Form 26Q", due: "2026-10-31", owner: "CA Suresh Rao", status: "filed", filedOn: "2026-10-29", proof: "26Q provisional receipt (sample)", note: "July to September deductions. Form 16A issued to vendors", kind: "tds" },
  { id: "f-registrar", name: "Registrar annual return", form: "Form O and Form P", due: "2026-09-30", owner: "Rahul Deshpande", amount: rupees(2_500), status: "filed", filedOn: "2026-09-30", proof: "Registrar acknowledgement", note: "Karnataka Societies Act, with AGM minutes and audited balance sheet", kind: "society" },
];

// ---------------------------------------------------------------- billing run

/** The formula in force. Changes are proposed and approved on the formula setup screen and apply from the next cycle. */
export const billingFormula = savedFormula;

/** Monthly maintenance for a flat: ₹3.50 per sq ft plus a ₹1,500 fixed levy (hybrid formula). */
export const maintenanceFor = (sqft: number): Paise => monthlyFor(savedFormula, sqft);

export type BillingFlat = {
  flat: string;
  resident: string;
  sqft: number;
  tenant?: boolean;
  arrears: Paise;
  lateFee: Paise;
  flag: "verified" | "arrears" | "rate-updated";
  note?: string;
  channel: string;
};

export const billingRun = {
  id: "BR-2026-12",
  month: "December 2026",
  due: "2026-12-20",
  status: "draft" as const,
  /** Monthly maintenance for all 320 flats under the formula in force (computed from the flat mix). */
  base: societyTotals(savedFormula).total,
  arrears: rupees(3_18_500),
  arrearsFlats: 28,
  lateFees: rupees(42_350),
  disputeCredits: rupees(14_200),
  reconciledBy: "Kavya (Steward accountant)",
  reconciledAt: "05 Dec 2026, 11:30 AM",
  exceptions: [
    { title: "12 flats with rate changes", body: "Includes 4 newly occupied penthouses in Tower D moving from the builder rate to the society rate.", tag: "Updated" },
    { title: "3 dispute credits approved", body: "₹14,200 credited, authorised by Meera Iyer (President), for clubhouse water ingress rework.", tag: "Credited" },
  ],
  flats: [
    { flat: "A-101", resident: "Rajiv Chawla", sqft: 1850, arrears: rupees(0), lateFee: rupees(0), flag: "verified", channel: "Email" },
    { flat: "B-402", resident: "Sunita Rao", sqft: 2400, arrears: rupees(19_800), lateFee: rupees(594), flag: "arrears", note: "2 prior billing cycles unpaid", channel: "WhatsApp" },
    { flat: "C-804", resident: "Deepa Nair", sqft: 1450, tenant: true, arrears: rupees(0), lateFee: rupees(0), flag: "verified", note: "Owner copy to K. G. Nair", channel: "WhatsApp" },
    { flat: "D-1201", resident: "Vikram Mehta", sqft: 3800, arrears: rupees(0), lateFee: rupees(0), flag: "rate-updated", note: "First bill at the society rate", channel: "Email" },
  ] as BillingFlat[],
};
export const billingTotal: Paise = paise(billingRun.base + billingRun.arrears + billingRun.lateFees - billingRun.disputeCredits);

// ---------------------------------------------------------------- operations

export const helpdesk = { open: 12, highPriority: 3, withinSla: 94, slaTarget: 90, firstResponseMins: 22, breached: { title: "Basement light, Tower B2", overBy: "4h over" }, categories: [ { name: "Plumbing", count: 5 }, { name: "Electrical", count: 4 }, { name: "Security", count: 3 } ] };

export const meetings = [
  { id: "m-q3", title: "Q3 managing committee review", date: "2026-12-18", time: "7:00 PM", place: "Clubhouse hall", status: "Agenda ready" },
  { id: "m-agm", title: "Annual General Meeting", date: "2027-01-24", time: "10:00 AM", place: "Amphitheatre and online", status: "Notice drafted", key: true },
];

export const agmPackReadiness = 75;

export const circulations = [
  { title: "Water tank cleaning schedule", date: "2026-12-04" },
  { title: "Basement EV charger policy update", date: "2026-11-28" },
];

export const registers = [
  { name: "Member register", detail: "Updated 02 Dec 2026", status: "Current" },
  { name: "Share register", detail: "320 active share certificates", status: "Current" },
  { name: "AGM minutes", detail: "FY 2025-26 signed and archived", status: "Archived" },
];

export const handover = {
  done: 9,
  total: 11,
  target: "March 2027",
  pending: [
    { title: "Update bank signatory mandate", owner: "Treasurer", due: "2027-01-15" },
    { title: "Upload signed fire NOC renewal", owner: "Secretary", due: "2026-12-22" },
  ],
};

export const stewardTeam = [
  { ...people.accountant, focus: "Ledger and invoices", active: "12 min ago" },
  { ...people.ca, focus: "Statutory compliance", active: "2 h ago" },
  { ...people.manager, focus: "Facilities", active: "4 min ago" },
];

export const seedActivity = [
  { who: "Kavya", what: "uploaded 42 vendor bills for Nov 2026", when: "Today, 10:15 AM" },
  { who: "CA Suresh Rao", what: "prepared the GSTR-1 draft for review", when: "Yesterday, 6:40 PM" },
  { who: "Imran", what: "marked the STP maintenance checklist complete", when: "Yesterday, 3:20 PM" },
];
