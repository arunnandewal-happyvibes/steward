"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Check, ChevronRight, FileText, Landmark, Lock, Phone, Plus, ShieldCheck, UserPlus } from "lucide-react";
import { approverStatus } from "@/components/approvals";
import { StepUpDialog } from "@/components/step-up";
import { contractDaysLeft, useVendorFlags, VendorChips } from "@/components/vendors";
import { Button, Card, CardHeader, Chip, LinkButton, Money, PageTitle, cx } from "@/components/ui";
import { formatDate, formatINR, sumPaise } from "@/lib/format";
import { people, TODAY } from "@/lib/sample-data";
import { useApprovals, useProto, useVendorState } from "@/lib/store";
import { paidThisYear, paymentsFor, proposedTds, tdsLabel, vendorById } from "@/lib/vendors";

export default function VendorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const v = vendorById(id);
  const flagsFor = useVendorFlags();
  const vs = useVendorState();
  const { approveBankChange, approveVendor } = useProto();
  const { all } = useApprovals();
  const [dialog, setDialog] = useState<"bank" | "vendor" | null>(null);

  if (!v) {
    return (
      <>
        <PageTitle eyebrow="Vendors" title="Vendor not found" />
        <Card className="p-6">
          <p className="text-muted">This vendor isn’t in the prototype.</p>
          <LinkButton href="/vendors" variant="secondary" className="mt-4">Back to vendors</LinkButton>
        </Card>
      </>
    );
  }

  const flags = flagsFor(v);
  const approved = vs.vendorApproved(v.id);
  const vendorSignoff = vs.vendorApproval(v.id);
  const change = vs.bankChange(v.id);
  const changeSignoff = vs.bankChangeApproval(v.id);
  const bank = change && changeSignoff ? { ...change.to, verifiedOn: TODAY, verifiedBy: `${people[changeSignoff.role].name} (${people[changeSignoff.role].role}), with a step-up check` } : v.bank;
  const paid = paymentsFor(v.id);
  const bills = all.filter((a) => a.vendorId === v.id);
  const days = contractDaysLeft(v);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        <Link href="/vendors" className="hover:text-forest">Vendors</Link>
        <ChevronRight aria-hidden className="size-3" />
        <span className="truncate text-charcoal">{v.name}</span>
      </nav>
      <PageTitle
        title={v.name}
        sub={`${v.category} · vendor since ${formatDate(v.onboardedOn)}`}
        action={approved ? <LinkButton href={`/approvals/new?vendor=${v.id}`} icon={Plus}>Capture a bill</LinkButton> : undefined}
      />
      <div className="-mt-3 mb-6"><VendorChips v={v} flags={flags} /></div>

      {v.status === "new" && (
        <Card className={cx("mb-6 p-5 sm:p-6", !approved && "border-brass")}>
          <div className="flex items-start gap-3">
            <UserPlus aria-hidden className="mt-1 size-5 shrink-0 text-brass-text" />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-xl">{approved ? "New vendor approved" : "Approve this new vendor"}</h2>
              {approved && vendorSignoff ? (
                <p className="mt-1 text-sm text-muted">Approved by {people[vendorSignoff.role].name} ({people[vendorSignoff.role].role}) with a step-up check, {vendorSignoff.at.toLowerCase()}. Bills from {v.name} can now be captured.</p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-muted">No bill from {v.name} can be captured or paid until an office-bearer approves it. Check the details below first.</p>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" />{v.note}</li>
                    <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" />GSTIN and PAN on file; bank account checked against a cancelled cheque by {v.bank.verifiedBy}.</li>
                    {v.contract && <li className="flex gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" /><span className="num">Proposed: {formatINR(v.contract.amount)} a {v.contract.per}, {formatDate(v.contract.start)} to {formatDate(v.contract.end)}.</span></li>}
                  </ul>
                  <Button className="mt-4 w-full sm:w-auto" icon={Lock} onClick={() => setDialog("vendor")}>Review and approve vendor</Button>
                </>
              )}
            </div>
          </div>
        </Card>
      )}

      {change && (
        <Card className={cx("mb-6 p-5 sm:p-6", !changeSignoff && "border-brass")}>
          <div className="flex items-start gap-3">
            <Landmark aria-hidden className="mt-1 size-5 shrink-0 text-brass-text" />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-xl">{changeSignoff ? "New bank details approved" : "Bank details change: payments held"}</h2>
              <div className="mt-3 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <BankBox title="Current account" b={v.bank} struck={!!changeSignoff} />
                <ArrowRight aria-hidden className="mx-auto size-5 rotate-90 text-muted sm:rotate-0" />
                <BankBox title="Requested account" b={change.to} highlight />
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-muted">Request</dt><dd>{change.reason} Received {formatDate(change.requested)}, logged by {change.loggedBy}.</dd></div>
                <div><dt className="text-xs text-muted">Call-back check</dt><dd className="flex gap-1.5"><Phone aria-hidden className="mt-0.5 size-3.5 shrink-0 text-forest" />{change.callBack}</dd></div>
              </dl>
              {changeSignoff ? (
                <p className="mt-4 flex items-start gap-2 rounded-lg bg-forest-tint px-3 py-2 text-sm text-forest-deep">
                  <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
                  Approved by {people[changeSignoff.role].name} ({people[changeSignoff.role].role}) with a step-up check, {changeSignoff.at.toLowerCase()}. The other office-bearers have been notified, and held payments go to the new account.
                </p>
              ) : (
                <>
                  <p className="mt-4 text-[13px] text-muted">Forged bank-change letters are a common fraud. Approve only if the call-back check was made on the number already on file. If anything looks wrong, don’t approve: ask Kavya to call the vendor again.</p>
                  <Button className="mt-3 w-full sm:w-auto" icon={Lock} onClick={() => setDialog("bank")}>Review and approve new bank details</Button>
                </>
              )}
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Contract and tax" icon={FileText} />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2 sm:p-6">
              {v.contract ? (
                <>
                  <Field label="Contract">{v.contract.ref === "Proposed" ? "Proposed, not signed yet" : <span className="num">{v.contract.ref}</span>}<span className="block text-[13px] text-muted">{v.contract.terms}</span></Field>
                  <Field label="Rate"><Money value={v.contract.amount} /> a {v.contract.per}</Field>
                  <Field label="Period"><span className="num">{formatDate(v.contract.start)} to {formatDate(v.contract.end)}</span>{days !== null && <span className={cx("block text-[13px]", days <= 60 ? "font-semibold text-brass-text" : "text-muted")}>{days < 0 ? "Ended" : `${days} days left`}</span>}</Field>
                </>
              ) : (
                <Field label="Contract">None<span className="block text-[13px] text-muted">{v.note}</span></Field>
              )}
              <Field label="GST">{v.gstin ? <span className="num">GSTIN {v.gstin}</span> : "Not registered"}<span className="block text-[13px] text-muted">{v.gstRate ? `Charges GST at ${v.gstRate}%` : "Declaration on file"}</span></Field>
              <Field label="PAN"><span className="num">{v.pan.slice(0, 5)}••••{v.pan.slice(-1)}</span></Field>
              <Field label="TDS">
                <span className="flex flex-wrap items-center gap-2">{tdsLabel(v)} <Chip tone="draft">Draft</Chip></span>
                <span className="block text-[13px] text-muted">{v.tds.basis}. CA Suresh Rao to confirm.</span>
              </Field>
            </dl>
          </Card>

          {bills.length > 0 && (
            <Card>
              <CardHeader title="Bills in approvals" action={<Link href="/approvals" className="text-[13px] font-semibold text-forest">All approvals →</Link>} />
              <ul className="divide-y divide-mist">
                {bills.map((a) => (
                  <li key={a.id}>
                    <Link href={`/approvals/${a.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-panel/50 sm:px-6">
                      <div className="min-w-0">
                        <p className="font-medium">{a.item}</p>
                        <p className="num text-xs text-muted">{a.invoice} · due {formatDate(a.due)} · {approverStatus(a)}</p>
                      </div>
                      <Money value={a.amount} className="font-serif text-lg" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader title="Paid this year" eyebrow={`${paid.length} bills · ${formatINR(paidThisYear(v.id))}`} />
            {paid.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted sm:px-6">No bills paid yet.</p>
            ) : (
              <>
                <table className="hidden w-full text-left text-sm sm:table">
                  <thead>
                    <tr className="border-b border-mist bg-panel text-[11px] font-semibold uppercase tracking-[0.05em] text-muted">
                      <th scope="col" className="px-6 py-2.5">Paid on</th>
                      <th scope="col" className="px-4 py-2.5">Invoice</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Amount</th>
                      <th scope="col" className="px-6 py-2.5 text-right">TDS deducted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paid.map((p) => (
                      <tr key={p.invoice} className="border-b border-mist last:border-0">
                        <td className="num px-6 py-2.5">{formatDate(p.paidOn)}</td>
                        <td className="px-4 py-2.5"><span className="num">{p.invoice}</span><span className="block text-xs text-muted">{p.item}</span></td>
                        <td className="px-4 py-2.5 text-right"><Money value={p.amount} /></td>
                        <td className="px-6 py-2.5 text-right text-muted"><Money value={proposedTds(v, p.amount)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="divide-y divide-mist sm:hidden">
                  {paid.map((p) => (
                    <li key={p.invoice} className="flex items-start justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm">{p.item}</p>
                        <p className="num text-xs text-muted">{p.invoice} · {formatDate(p.paidOn)}</p>
                      </div>
                      <div className="text-right">
                        <Money value={p.amount} className="text-sm font-semibold" />
                        <p className="num text-xs text-muted">TDS {formatINR(proposedTds(v, p.amount))}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">
                  Total <span className="num font-semibold text-charcoal">{formatINR(sumPaise(paid.map((p) => p.amount)))}</span>. TDS shown is worked out with the draft rate; the deposited figures come from the challans once the tax screens are built.
                </p>
              </>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Bank account for payments</p>
            <p className="num mt-1 font-semibold">{bank.name} ••{bank.last4}</p>
            <p className="num text-[13px] text-muted">IFSC {bank.ifsc}</p>
            <p className="mt-2 text-[13px] text-muted">Verified {formatDate(bank.verifiedOn)} by {bank.verifiedBy}.</p>
            <p className="mt-3 border-t border-mist pt-3 text-xs text-muted">Bank details change only on the vendor’s written request, after a call to the number on file, and with an office-bearer’s step-up approval. They can’t be edited here.</p>
          </Card>

          <Card className="p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Contact</p>
            <p className="mt-1 font-semibold">{v.contact.name}</p>
            <p className="num text-[13px] text-muted">{v.contact.phone}</p>
          </Card>

          <Card>
            <CardHeader title="Documents" eyebrow="Sample: filed in the vault in the product" />
            <ul className="divide-y divide-mist">
              {v.documents.map((d) => (
                <li key={d.name} className="flex items-start gap-3 px-5 py-3 sm:px-6">
                  <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                  <div className="min-w-0">
                    <p className="text-sm">{d.name}</p>
                    <p className="num text-xs text-muted">{formatDate(d.date)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {v.note && v.status !== "new" && (
            <Card className="p-5 sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">Note</p>
              <p className="mt-1 text-sm">{v.note}</p>
              {v.id === "verticor" && <Link href="/savings" className="mt-2 inline-block text-[13px] font-semibold text-forest">Counted in the savings report →</Link>}
            </Card>
          )}
        </div>
      </div>

      <StepUpDialog
        open={dialog === "bank" && !!change}
        label="Bank details change"
        title={`Approve new bank details for ${v.name}`}
        confirmLabel="Confirm and approve change"
        doneTitle="New bank details approved"
        doneBody={<>Future payments to {v.name} go to {change?.to.name} ••{change?.to.last4}. The other office-bearers have been notified.</>}
        onConfirm={() => approveBankChange(v.id)}
        onClose={() => setDialog(null)}
      >
        {change && (
          <div className="rounded-lg bg-panel p-4 text-sm">
            <p className="text-xs text-muted">From</p>
            <p className="num">{v.bank.name} ••{v.bank.last4} · {v.bank.ifsc}</p>
            <p className="mt-2 text-xs text-muted">To</p>
            <p className="num font-semibold">{change.to.name} ••{change.to.last4} · {change.to.ifsc}</p>
            <p className="mt-2 text-xs text-muted">{change.callBack}</p>
          </div>
        )}
      </StepUpDialog>

      <StepUpDialog
        open={dialog === "vendor"}
        label="New vendor"
        title={`Approve ${v.name} as a vendor`}
        confirmLabel="Confirm and approve vendor"
        doneTitle="Vendor approved"
        doneBody={<>Bills from {v.name} can now be captured. Each bill still needs its own approval.</>}
        onConfirm={() => approveVendor(v.id)}
        onClose={() => setDialog(null)}
      >
        <div className="rounded-lg bg-panel p-4 text-sm">
          <p>{v.category}{v.contract ? <span className="num"> · {formatINR(v.contract.amount)} a {v.contract.per}</span> : null}</p>
          <p className="num mt-1 text-muted">Pays to {v.bank.name} ••{v.bank.last4} · GSTIN {v.gstin}</p>
        </div>
      </StepUpDialog>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

function BankBox({ title, b, highlight, struck }: { title: string; b: { name: string; last4: string; ifsc: string }; highlight?: boolean; struck?: boolean }) {
  return (
    <div className={cx("rounded-lg border p-3", highlight ? "border-brass bg-brass-tint/40" : "border-mist bg-panel/60")}>
      <p className="text-xs text-muted">{title}{struck ? " (replaced)" : ""}</p>
      <p className={cx("num font-semibold", struck && "text-muted line-through")}>{b.name} ••{b.last4}</p>
      <p className="num text-[13px] text-muted">IFSC {b.ifsc}</p>
    </div>
  );
}
