"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, FileUp, Send } from "lucide-react";
import { CheckList } from "@/components/bill-checks";
import { Button, Card, CardHeader, Chip, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import { billChecks, blocks } from "@/lib/bills";
import { parseRupees, toInput } from "@/lib/billing";
import { formatINR, paise, type Paise } from "@/lib/format";
import { approvalSeeds, needsStepUp, people, STEP_UP_LIMIT, TODAY } from "@/lib/sample-data";
import { useProto, useVendorState } from "@/lib/store";
import { gstWithin, proposedTds, vendorById, vendors } from "@/lib/vendors";

export default function CaptureBillPage() {
  return (
    <Suspense>
      <CaptureBill />
    </Suspense>
  );
}

const inputCls = "mt-1.5 block min-h-11 w-full rounded-lg border border-mist bg-white px-3 text-sm focus:border-forest focus:outline-none";

function CaptureBill() {
  const router = useRouter();
  const params = useSearchParams();
  const { captureBill, capturedBills, role } = useProto();
  const vs = useVendorState();
  const [vendorId, setVendorId] = useState(params.get("vendor") ?? "");
  const [invoice, setInvoice] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(TODAY);
  const [due, setDue] = useState("2026-12-20");
  const [amountText, setAmountText] = useState("");
  const [item, setItem] = useState("");
  const [detail, setDetail] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);

  const v = vendorById(vendorId);
  const amount = parseRupees(amountText);
  const contract = v?.contract && v.contract.ref !== "Proposed" ? v.contract : undefined;
  const above = !!(contract && amount && amount > contract.amount);

  const checks = useMemo(() => {
    if (!v) return [];
    return billChecks({ vendorId: v.id, invoice, amount: amount ?? paise(0) }, v, {
      bills: [...capturedBills, ...approvalSeeds],
      vendorApproved: vs.vendorApproved(v.id),
      bankChangePending: vs.bankChangePending(v.id),
    });
  }, [v, invoice, amount, capturedBills, vs]);

  const missing = {
    vendor: !v,
    invoice: !invoice.trim(),
    amount: !amount || amount <= 0,
    item: !item.trim(),
    reason: above && !reason.trim(),
    dates: !invoiceDate || !due || due < invoiceDate,
  };
  const incomplete = Object.values(missing).some(Boolean);
  const stopped = blocks(checks);

  const pickVendor = (id: string) => {
    setVendorId(id);
    const nv = vendorById(id);
    // Prefill the contract rate, unless the user typed their own amount.
    const untouched = !amountText || (contract && amountText === toInput(contract.amount));
    if (untouched) setAmountText(nv?.contract && nv.contract.ref !== "Proposed" ? toInput(nv.contract.amount) : "");
  };

  const submit = () => {
    setTried(true);
    if (incomplete || stopped || !v || !amount) return;
    const id = captureBill({ vendorId: v.id, invoice: invoice.trim(), invoiceDate, due, amount, item: item.trim(), detail: detail.trim() || v.category, budgetHead: v.budgetHead, varianceReason: above ? reason.trim() : undefined });
    if (id) router.push(`/approvals/${id}`);
  };

  const err = (k: keyof typeof missing) => tried && missing[k];

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        <Link href="/approvals" className="hover:text-forest">Approvals</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span className="text-charcoal">Capture a bill</span>
      </nav>
      <PageTitle title="Capture a bill" sub="Enter the vendor's invoice. It's checked as you type, then goes to the office-bearers who must approve it." />

      <div className="mb-6"><PrototypeNote>try Otis Elevator India with invoice number OT-9821 to see the duplicate check, or Kaveri Pest Control to see a vendor that isn’t approved yet.</PrototypeNote></div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader eyebrow="Step 1" title="Invoice" />
          <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <div className="sm:col-span-2">
              <label htmlFor="vendor" className="text-sm font-semibold">Vendor</label>
              <select id="vendor" value={vendorId} onChange={(e) => pickVendor(e.target.value)} className={cx(inputCls, err("vendor") && "border-brick")} aria-invalid={err("vendor") || undefined}>
                <option value="">Choose a vendor</option>
                {vendors.map((x) => (
                  <option key={x.id} value={x.id}>{x.name}{x.status === "new" && !vs.vendorApproved(x.id) ? " (not approved yet)" : ""}</option>
                ))}
              </select>
              {v && <p className="mt-1.5 text-xs text-muted">{v.category} · budget head {v.budgetHead} · {contract ? `contract ${formatINR(contract.amount)} a ${contract.per}` : "no annual contract"}</p>}
              {err("vendor") && <p className="mt-1 text-xs text-brick">Choose the vendor that sent the invoice.</p>}
            </div>
            <div>
              <label htmlFor="inv" className="text-sm font-semibold">Invoice number</label>
              <input id="inv" value={invoice} onChange={(e) => setInvoice(e.target.value)} placeholder="For example INV-8922" className={cx(inputCls, "num", err("invoice") && "border-brick")} aria-invalid={err("invoice") || undefined} />
              {err("invoice") && <p className="mt-1 text-xs text-brick">Enter the number printed on the invoice.</p>}
            </div>
            <div>
              <label htmlFor="amt" className="text-sm font-semibold">Invoice amount, including GST</label>
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 mt-[3px] -translate-y-1/2 text-sm text-muted">₹</span>
                <input id="amt" inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} placeholder="0" className={cx(inputCls, "num pl-7", err("amount") && "border-brick")} aria-invalid={err("amount") || undefined} />
              </div>
              {amountText && !amount ? <p className="mt-1 text-xs text-brick">Enter an amount in rupees, like 42500 or 42,500.50.</p> : err("amount") && <p className="mt-1 text-xs text-brick">Enter the amount.</p>}
            </div>
            <div>
              <label htmlFor="idate" className="text-sm font-semibold">Invoice date</label>
              <input id="idate" type="date" value={invoiceDate} max={TODAY} onChange={(e) => setInvoiceDate(e.target.value)} className={cx(inputCls, "num")} />
            </div>
            <div>
              <label htmlFor="due" className="text-sm font-semibold">Payment due</label>
              <input id="due" type="date" value={due} min={invoiceDate} onChange={(e) => setDue(e.target.value)} className={cx(inputCls, "num", err("dates") && "border-brick")} />
              {err("dates") && <p className="mt-1 text-xs text-brick">The due date can’t be before the invoice date.</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="item" className="text-sm font-semibold">What it’s for</label>
              <input id="item" value={item} onChange={(e) => setItem(e.target.value)} placeholder="For example: December security staff" className={cx(inputCls, err("item") && "border-brick")} aria-invalid={err("item") || undefined} />
              {err("item") && <p className="mt-1 text-xs text-brick">Say what the bill is for, in a few words.</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="detail" className="text-sm font-semibold">Detail <span className="font-normal text-muted">(optional)</span></label>
              <input id="detail" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="For example: 16 guards and a supervisor" className={inputCls} />
            </div>
            {above && (
              <div className="sm:col-span-2">
                <label htmlFor="reason" className="text-sm font-semibold">Why is it above the contract rate?</label>
                <textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: two extra guards for Diwali week, approved at the November meeting." className={cx(inputCls, "py-2", err("reason") && "border-brick")} aria-invalid={err("reason") || undefined} />
                {err("reason") && <p className="mt-1 text-xs text-brick">The approvers see this reason, so it’s needed when a bill is above the contract.</p>}
              </div>
            )}
            <div className="sm:col-span-2">
              <p className="text-sm font-semibold">Invoice copy</p>
              <div className="mt-1.5 flex flex-col items-start gap-2 rounded-lg border border-dashed border-mist bg-panel/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[13px] text-muted">In the product, the PDF or photo is attached here, scanned and filed in the vault. The prototype doesn’t store files.</p>
                <Button variant="secondary" size="sm" icon={FileUp} disabled>Attach invoice</Button>
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader eyebrow="Step 2" title="Checks" />
            <div className="p-5 sm:p-6">
              {v ? <CheckList checks={checks} /> : <p className="text-sm text-muted">Choose a vendor to run the checks.</p>}
            </div>
          </Card>

          {v && amount ? <Routing amount={amount} vendorId={v.id} role={role} /> : null}

          <div className="rounded-lg border border-mist bg-white p-4">
            <Button className="w-full" icon={Send} onClick={submit} disabled={stopped}>Send for approval</Button>
            {stopped && <p className="mt-2 text-xs text-brick">This bill can’t be sent: a check has stopped it. See the checks above.</p>}
            {tried && incomplete && !stopped && <p className="mt-2 text-xs text-brick">Some fields need attention.</p>}
            <p className="mt-2 text-xs text-muted">You’ll be recorded as {people[role].name} ({people[role].role}) capturing this bill, so you can’t approve it yourself.</p>
          </div>
        </div>
      </div>
    </>
  );
}

function Routing({ amount, vendorId, role }: { amount: Paise; vendorId: string; role: keyof typeof people }) {
  const v = vendorById(vendorId)!;
  const tds = proposedTds(v, amount);
  const gst = gstWithin(amount, v.gstRate);
  const step = needsStepUp(amount);
  return (
    <Card className="p-5 sm:p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Who approves it</p>
      <p className="mt-1 text-sm">
        {step ? `Two office-bearers, each with a step-up check (above ${formatINR(STEP_UP_LIMIT)}).` : "One office-bearer, in one tap."}{" "}
        Not you, as {people[role].role}.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-mist pt-4">
        <p className="text-sm font-semibold">Payment split</p>
        <Chip tone="draft">Draft · CA to confirm</Chip>
      </div>
      <dl className="mt-2 space-y-1.5 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-muted">GST inside the amount</dt><dd className="num">{formatINR(gst)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">{v.tds.section ? `TDS, ${v.tds.section} at ${v.tds.rateBp / 100}%` : "TDS: none on goods"}</dt><dd className="num">{formatINR(tds)}</dd></div>
        <div className="flex justify-between gap-3 border-t border-mist pt-1.5 font-semibold"><dt>Paid to the vendor</dt><dd><Money value={paise(amount - tds)} /></dd></div>
      </dl>
    </Card>
  );
}
