/**
 * Bank statement credits for the prototype's reconciliation screens.
 * No bank is connected: these are sample entries for the current cycle.
 */
import { Paise, rupees, sumPaise } from "./format";

export const bankAccount = { name: "HDFC Main Society A/c", masked: "••8821", importedAt: "05 Dec 2026, 6:30 PM" };

/** Credits on the statement this cycle, and how many the system matched automatically. */
export const CYCLE_CREDITS = 148;

export type MatchedCredit = {
  id: string;
  date: string;
  time: string;
  mode: string;
  narration: string;
  amount: Paise;
  flat: string;
  resident: string;
  bill: string;
  method: string;
};

/** The most recent automatic matches (a sample of the cycle's matched credits). */
export const recentMatches: MatchedCredit[] = [
  { id: "m1", date: "2026-12-04", time: "2:22 PM", mode: "UPI", narration: "UPI-CR-4340192841-KESHAV", amount: rupees(7_975), flat: "A-102", resident: "Keshav Murthy", bill: "Nov maintenance", method: "Flat number in the UPI note" },
  { id: "m2", date: "2026-12-03", time: "6:04 PM", mode: "NEFT", narration: "NEFT-HDFCN263481-RAVI SHANKAR", amount: rupees(14_800), flat: "D-1203", resident: "Ravi Shankar", bill: "Nov maintenance", method: "Sender name and exact amount" },
  { id: "m3", date: "2026-12-02", time: "11:05 AM", mode: "UPI", narration: "UPI-CR-9281746201-THOMAS G", amount: rupees(12_700), flat: "C-1004", resident: "Thomas George", bill: "Nov maintenance", method: "Flat number in the UPI note" },
  { id: "m4", date: "2026-12-02", time: "9:40 AM", mode: "UPI", narration: "UPI-CR-7719402213-KAVITHA", amount: rupees(9_900), flat: "B-404", resident: "Kavitha Rao", bill: "Nov maintenance", method: "Sender name and exact amount" },
  { id: "m5", date: "2026-12-01", time: "10:12 AM", mode: "NEFT", narration: "NEFT-ICIC0091822-FARIDA KHAN", amount: rupees(8_500), flat: "A-805", resident: "Farida Khan", bill: "Nov maintenance", method: "Registered bank account of the member" },
  { id: "m6", date: "2026-12-01", time: "8:45 AM", mode: "UPI", narration: "UPI-CR-5520918374-GANESH", amount: rupees(6_575), flat: "E-305", resident: "Ganesh Iyer", bill: "Nov maintenance", method: "Flat number in the UPI note" },
];

export const LEDGER_HEADS = [
  "Refundable deposits",
  "Utility rebates (income)",
  "Miscellaneous income",
  "Clubhouse booking deposits",
  "Suspense (awaiting evidence)",
] as const;
export type LedgerHead = (typeof LEDGER_HEADS)[number];

export type Suggestion =
  | { type: "flat"; flat: string; title: string; reason: string; confidence: "High" | "Medium" }
  | { type: "head"; head: LedgerHead; title: string; reason: string; confidence: "High" | "Medium"; note?: string }
  | { type: "choose"; flats: string[]; title: string; reason: string }
  | { type: "none"; title: string; reason: string };

export type UnmatchedCredit = {
  id: string;
  date: string;
  mode: string;
  narration: string;
  amount: Paise;
  suggestion: Suggestion;
};

/** Credits the system could not match on its own. Kavya (Steward accountant) proposed the suggestions. */
export const unmatchedCredits: UnmatchedCredit[] = [
  {
    id: "u1", date: "2026-12-03", mode: "IMPS", narration: "IMPS/P2A/638291048291/RAJESH K/HDFC", amount: rupees(10_600),
    suggestion: { type: "flat", flat: "C-303", title: "Flat C-303, Rajesh Kumar (owner)", reason: "The name in the transfer note matches the owner, and the amount equals the November bill exactly.", confidence: "High" },
  },
  {
    id: "u2", date: "2026-12-02", mode: "UPI", narration: "UPI/433918290123/RENTAL DEPOSIT 504/PAYTM", amount: rupees(18_000),
    suggestion: { type: "head", head: "Refundable deposits", title: "Tenant move-in deposit for B-504", reason: "The note says \"rental deposit 504\" and B-504 has a tenant move-in waiting for its deposit.", confidence: "Medium" },
  },
  {
    id: "u3", date: "2026-12-01", mode: "RTGS", narration: "RTGS/CORP4829103/BESCOM SOLAR EXPORT REBATE", amount: rupees(45_000),
    suggestion: { type: "head", head: "Utility rebates (income)", title: "BESCOM solar export rebate", reason: "The sender is BESCOM and the note names the solar export rebate for the common-area panels.", confidence: "High", note: "Recorded as income. It is not added to the savings report unless it is linked to evidence of an error that was corrected." },
  },
  {
    id: "u4", date: "2026-11-30", mode: "NEFT", narration: "NEFT/KKBK26190284/MAINT SHARMA/KOTAK", amount: rupees(8_850),
    suggestion: { type: "choose", flats: ["E-203", "A-601"], title: "E-203 (Amit Sharma) or A-601 (Rohit Sharma)", reason: "Both flats owe exactly ₹8,850 for November and both owners are named Sharma. A person has to decide." },
  },
  {
    id: "u5", date: "2026-11-29", mode: "Cash", narration: "CASH DEPOSIT AT BRANCH BR-MG ROAD", amount: rupees(25_000),
    suggestion: { type: "none", title: "No match found", reason: "Possibly a clubhouse booking deposit paid at the branch. It needs the physical receipt book to confirm." },
  },
  {
    id: "u6", date: "2026-11-28", mode: "UPI", narration: "UPI/432019482710/GARDEN SCRAP SALE/GPAY", amount: rupees(30_550),
    suggestion: { type: "head", head: "Miscellaneous income", title: "Garden scrap and pruned wood sale", reason: "Matches the scrap sale logged in the gate pass register on 28 Nov.", confidence: "Medium" },
  },
];

export const unmatchedTotal: Paise = sumPaise(unmatchedCredits.map((u) => u.amount));
