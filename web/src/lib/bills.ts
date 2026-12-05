/**
 * Checks run on every vendor bill before an office-bearer approves it (workflow 3).
 * The same function runs at capture time and on the approval screens, so what the
 * approver sees is what the person capturing the bill saw.
 */
import { formatDate, formatINR, type Paise } from "./format";
import { needsStepUp, STEP_UP_LIMIT, type ApprovalSeed } from "./sample-data";
import { payments, type Vendor } from "./vendors";

export type CheckLevel = "ok" | "info" | "warn" | "block";
export type BillCheck = { id: string; level: CheckLevel; label: string; detail?: string };

export type BillInput = { id?: string; vendorId: string; invoice: string; amount: Paise };

const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");

/** A bill with the same vendor and invoice number that was already paid or is already in approvals. */
export function findDuplicate(bill: BillInput, bills: ApprovalSeed[]) {
  const inv = norm(bill.invoice);
  if (!inv) return null;
  const paid = payments.find((p) => p.vendorId === bill.vendorId && norm(p.invoice) === inv);
  if (paid) return { kind: "paid" as const, text: `Invoice ${paid.invoice} was already paid on ${formatDate(paid.paidOn)} (${formatINR(paid.amount)}).` };
  const open = bills.find((b) => b.id !== bill.id && b.vendorId === bill.vendorId && norm(b.invoice) === inv);
  if (open) return { kind: "open" as const, text: `Invoice ${open.invoice} is already in approvals (${formatINR(open.amount)}).` };
  return null;
}

export function billChecks(
  bill: BillInput,
  vendor: Vendor,
  ctx: { bills: ApprovalSeed[]; vendorApproved: boolean; bankChangePending: boolean; stewardCheck?: string },
): BillCheck[] {
  const out: BillCheck[] = [];

  if (vendor.status === "new" && !ctx.vendorApproved)
    out.push({ id: "vendor", level: "block", label: "New vendor not approved yet", detail: "An office-bearer must approve this vendor, with a step-up check, before any bill can be paid." });

  const dup = findDuplicate(bill, ctx.bills);
  if (dup) out.push({ id: "duplicate", level: "block", label: "Possible duplicate", detail: dup.text });
  else if (bill.invoice.trim()) out.push({ id: "duplicate", level: "ok", label: "Not a duplicate", detail: "No paid or pending bill from this vendor has the same invoice number." });

  if (vendor.contract && vendor.contract.ref !== "Proposed") {
    const c = vendor.contract;
    const diff = bill.amount - c.amount;
    if (bill.amount <= 0) {
      /* nothing to compare yet */
    } else if (diff === 0) out.push({ id: "rate", level: "ok", label: "Matches the contract rate", detail: `${formatINR(c.amount)} a ${c.per}, contract ${c.ref}.` });
    else if (diff > 0) out.push({ id: "rate", level: "warn", label: `${formatINR(diff as Paise)} above the contract rate`, detail: `The contract rate is ${formatINR(c.amount)} a ${c.per}. The approver will see the reason given.` });
    else out.push({ id: "rate", level: "info", label: `${formatINR(-diff as Paise)} below the contract rate`, detail: `The contract rate is ${formatINR(c.amount)} a ${c.per}, so this may be a part bill or a deduction.` });
  } else if (vendor.id === "hydrotech") out.push({ id: "rate", level: "ok", label: "Purchase order and three quotes on file", detail: "One-off purchase, not a contract." });
  else out.push({ id: "rate", level: "info", label: "No annual contract", detail: "Paid per job against the vendor's rate card." });

  out.push(
    vendor.gstRate
      ? { id: "gst", level: "ok", label: "GSTIN on file", detail: vendor.gstin }
      : { id: "gst", level: "info", label: "Vendor not registered for GST", detail: "Declaration on file. No GST on this bill." },
  );

  out.push(
    ctx.bankChangePending
      ? { id: "bank", level: "warn", label: "Bank details change pending", detail: "Payment is held until an office-bearer approves the new account." }
      : { id: "bank", level: "ok", label: `Pays to verified account ••${vendor.bank.last4}`, detail: `${vendor.bank.name}, verified ${formatDate(vendor.bank.verifiedOn)}.` },
  );

  if (ctx.stewardCheck) out.push({ id: "steward", level: "ok", label: ctx.stewardCheck, detail: "Checked by the Steward accountant." });

  if (needsStepUp(bill.amount))
    out.push({ id: "limit", level: "info", label: `Above ${formatINR(STEP_UP_LIMIT)}`, detail: "Needs two office-bearers, each with a fresh step-up check." });

  return out;
}

export const blocks = (checks: BillCheck[]) => checks.some((c) => c.level === "block");
