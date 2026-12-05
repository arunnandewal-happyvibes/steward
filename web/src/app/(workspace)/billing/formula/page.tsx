"use client";

import { useMemo, useState } from "react";
import { BellRing, CircleAlert, CircleCheck, Clock, FileText, Gavel, Landmark, Percent, RotateCcw, Send, Undo2, Users, X } from "lucide-react";
import { BillingTabs } from "@/components/billing-tabs";
import { StepUpDialog } from "@/components/step-up";
import { Button, Card, CardHeader, Chip, Money, PageTitle, PrototypeNote, cx } from "@/components/ui";
import {
  breakdownFor, GST_CHECK_ABOVE, LIMITS, METHODS, needsGeneralBody, NEXT_CYCLE, parseRupees, previewFlats, sameFormula,
  savedFormula, societyTotals, toInput, type FieldKey, type Formula, type Method,
} from "@/lib/billing";
import { formatDate, formatINR, paise, percent, type Paise } from "@/lib/format";
import { people, society } from "@/lib/sample-data";
import { useProto } from "@/lib/store";

type Draft = Record<FieldKey, string>;

const toDraft = (f: Formula): Draft => ({
  perSqFt: toInput(f.perSqFt),
  fixedLevy: toInput(f.fixedLevy),
  flatRate: toInput(f.flatRate),
  sinkingFund: toInput(f.sinkingFund),
  graceDays: String(f.graceDays),
  lateFeeAnnualPct: String(f.lateFeeAnnualPct),
});

const MONEY_FIELDS: FieldKey[] = ["perSqFt", "fixedLevy", "flatRate", "sinkingFund"];

const FIELD_LABEL: Record<FieldKey, string> = {
  perSqFt: "Rate per sq ft",
  fixedLevy: "Fixed levy per flat",
  flatRate: "Flat rate per flat",
  sinkingFund: "Sinking fund per flat",
  graceDays: "Grace period",
  lateFeeAnnualPct: "Late fee rate",
};

function parseDraft(method: Method, d: Draft): { formula: Formula | null; errors: Partial<Record<FieldKey, string>> } {
  const errors: Partial<Record<FieldKey, string>> = {};
  const values: Partial<Record<FieldKey, number>> = {};
  for (const key of Object.keys(d) as FieldKey[]) {
    const isMoney = MONEY_FIELDS.includes(key);
    const n = isMoney ? parseRupees(d[key]) : /^\d{1,3}$/.test(d[key].trim()) ? Number(d[key].trim()) : null;
    const { min, max } = LIMITS[key];
    const fmt = (v: number) => (isMoney ? formatINR(paise(v)) : key === "graceDays" ? `${v} days` : `${v}%`);
    if (n === null) errors[key] = isMoney ? "Enter an amount, for example 3.50" : "Enter a whole number";
    else if (n < min || n > max) errors[key] = `Between ${fmt(min)} and ${fmt(max)}`;
    else values[key] = n;
  }
  // Only fields the chosen method uses can block the proposal.
  const used: FieldKey[] = ["sinkingFund", "graceDays", "lateFeeAnnualPct", ...(method === "flat" ? (["flatRate"] as FieldKey[]) : method === "hybrid" ? (["perSqFt", "fixedLevy"] as FieldKey[]) : (["perSqFt"] as FieldKey[]))];
  const blocking = Object.fromEntries(Object.entries(errors).filter(([k]) => used.includes(k as FieldKey)));
  if (Object.keys(blocking).length) return { formula: null, errors: blocking };
  return {
    errors: {},
    formula: {
      method,
      perSqFt: paise(values.perSqFt ?? savedFormula.perSqFt),
      fixedLevy: paise(values.fixedLevy ?? savedFormula.fixedLevy),
      flatRate: paise(values.flatRate ?? savedFormula.flatRate),
      sinkingFund: paise(values.sinkingFund ?? 0),
      graceDays: values.graceDays ?? savedFormula.graceDays,
      lateFeeAnnualPct: values.lateFeeAnnualPct ?? savedFormula.lateFeeAnnualPct,
    },
  };
}

/** Plain-language list of what differs between two formulas. Fields the new method does not use are left out. */
function changesBetween(a: Formula, b: Formula): { label: string; from: string; to: string }[] {
  const out: { label: string; from: string; to: string }[] = [];
  const method = (m: Method) => METHODS.find((x) => x.id === m)!.title;
  if (a.method !== b.method) out.push({ label: "Method", from: method(a.method), to: method(b.method) });
  const uses = (f: Formula, k: FieldKey) => (k === "perSqFt" ? f.method !== "flat" : k === "fixedLevy" ? f.method === "hybrid" : k === "flatRate" ? f.method === "flat" : true);
  for (const k of MONEY_FIELDS) {
    if ((uses(a, k) || uses(b, k)) && (a[k] !== b[k] || uses(a, k) !== uses(b, k))) {
      const show = (f: Formula) => (uses(f, k) ? formatINR(f[k] as Paise) : "not used");
      if (show(a) !== show(b)) out.push({ label: FIELD_LABEL[k], from: show(a), to: show(b) });
    }
  }
  if (a.graceDays !== b.graceDays) out.push({ label: FIELD_LABEL.graceDays, from: `${a.graceDays} days`, to: `${b.graceDays} days` });
  if (a.lateFeeAnnualPct !== b.lateFeeAnnualPct) out.push({ label: FIELD_LABEL.lateFeeAnnualPct, from: `${a.lateFeeAnnualPct}% a year`, to: `${b.lateFeeAnnualPct}% a year` });
  return out;
}

function Delta({ from, to }: { from: Paise; to: Paise }) {
  const d = to - from;
  if (!d) return <Chip tone="draft" icon={false}>No change</Chip>;
  return <Chip tone={d > 0 ? "pending" : "info"} icon={false}>{d > 0 ? "Up" : "Down"} {formatINR(paise(Math.abs(d)))}</Chip>;
}

function MoneyField({ id, label, hint, value, error, disabled, onChange, suffix }: { id: FieldKey; label: string; hint: string; value: string; error?: string; disabled: boolean; onChange: (v: string) => void; suffix?: string }) {
  const isMoney = MONEY_FIELDS.includes(id);
  return (
    <div>
      <label htmlFor={id} className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">{label}</label>
      <div className={cx("mt-1 flex h-11 items-center rounded-lg border bg-white px-3", error ? "border-brick" : "border-mist focus-within:border-forest", disabled && "bg-panel")}>
        {isMoney && <span className="text-muted">₹</span>}
        <input id={id} value={value} disabled={disabled} inputMode="decimal" onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={`${id}-hint`} className="num w-full bg-transparent px-2 text-base focus:outline-none disabled:text-muted" />
        {suffix && <span className="whitespace-nowrap text-sm text-muted">{suffix}</span>}
      </div>
      <p id={`${id}-hint`} className={cx("mt-1 text-xs", error ? "flex items-center gap-1 font-semibold text-brick" : "text-muted")}>
        {error ? <><CircleAlert aria-hidden className="size-3.5" />{error}</> : hint}
      </p>
    </div>
  );
}

export default function FormulaPage() {
  const { role, formulaProposal, proposeFormula, approveFormula, withdrawFormula } = useProto();
  const locked = !!formulaProposal;
  const canEdit = role === "treasurer" && !locked;
  const start = formulaProposal?.formula ?? savedFormula;
  const [method, setMethod] = useState<Method>(start.method);
  const [draft, setDraft] = useState<Draft>(toDraft(start));
  const [proposing, setProposing] = useState(false);
  const [reason, setReason] = useState("");
  const [approving, setApproving] = useState(false);

  // While a proposal exists the form shows it; otherwise it shows the treasurer's edits.
  const shownMethod = formulaProposal ? formulaProposal.formula.method : method;
  const shownDraft = formulaProposal ? toDraft(formulaProposal.formula) : draft;
  const { formula, errors } = useMemo(() => parseDraft(shownMethod, shownDraft), [shownMethod, shownDraft]);
  const proposed = formula ?? savedFormula;
  const changes = changesBetween(savedFormula, proposed);
  const dirty = !!formula && !sameFormula(savedFormula, formula) && changes.length > 0;

  const current = societyTotals(savedFormula);
  const next = societyTotals(proposed);
  const set = (k: FieldKey) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const resetForm = () => {
    setMethod(savedFormula.method);
    setDraft(toDraft(savedFormula));
  };

  const lateExample = useMemo(() => {
    const overdue = 990000; // ₹9,900, a 3BHK's monthly bill
    return paise(Math.round((overdue * proposed.lateFeeAnnualPct * 30) / 36500));
  }, [proposed.lateFeeAnnualPct]);

  const propChanges = formulaProposal ? changesBetween(savedFormula, formulaProposal.formula) : [];
  const generalBody = formulaProposal ? needsGeneralBody(savedFormula, formulaProposal.formula) : needsGeneralBody(savedFormula, proposed);

  return (
    <>
      <PageTitle
        eyebrow={`Billing · rules · ${society.name}`}
        title="Billing formula"
        sub="How each flat's monthly maintenance is worked out, and the late fee on overdue bills."
      />
      <BillingTabs />

      {formulaProposal && (
        <Card className={cx("mb-6 border-l-4 p-5 sm:p-6", formulaProposal.approvedBy ? "border-l-forest" : "border-l-brass")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {formulaProposal.approvedBy
                ? <Chip tone="approved">Approved · takes effect with the {NEXT_CYCLE.label}</Chip>
                : <Chip tone="pending">Proposed change · waiting for a second office-bearer</Chip>}
              <h2 className="mt-2 font-serif text-xl">{formulaProposal.approvedBy ? "New formula approved" : "Formula change proposed"}</h2>
              <p className="mt-1 text-sm text-muted">
                Proposed by {people[formulaProposal.proposedBy].name} ({people[formulaProposal.proposedBy].role}), {formulaProposal.proposedAt.toLowerCase()}.
                {formulaProposal.approvedBy && <> Approved by {people[formulaProposal.approvedBy.role].name} ({people[formulaProposal.approvedBy.role].role}) with a step-up check, {formulaProposal.approvedBy.at.toLowerCase()}.</>}
              </p>
              <p className="mt-2 text-sm"><span className="font-semibold">Reason: </span>{formulaProposal.reason}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!formulaProposal.approvedBy && role !== formulaProposal.proposedBy && <Button icon={CircleCheck} onClick={() => setApproving(true)}>Review and approve</Button>}
              {!formulaProposal.approvedBy && role === formulaProposal.proposedBy && <Button variant="secondary" icon={Undo2} onClick={withdrawFormula}>Withdraw proposal</Button>}
            </div>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            {propChanges.map((c) => (
              <li key={c.label} className="rounded-lg bg-panel px-3 py-2"><span className="text-muted">{c.label}: </span><span className="num">{c.from} → <strong>{c.to}</strong></span></li>
            ))}
          </ul>
          {!formulaProposal.approvedBy && role === formulaProposal.proposedBy && <p className="mt-3 text-xs text-muted">You proposed this, so another office-bearer must approve it. Switch to the President or Secretary from the menu at top right to try it.</p>}
          {generalBody && <p className="mt-3 flex items-start gap-2 text-xs text-brass-text"><Users aria-hidden className="mt-0.5 size-3.5 shrink-0" />The method, fixed levy or sinking fund changes, so the general body must ratify it at its next meeting (sample rule: confirm against the bye-laws).</p>}
          <p className="mt-2 text-xs text-muted">The December run uses the current formula. Bills already issued are not changed.</p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {!canEdit && !locked && <p className="rounded-lg border border-mist bg-white p-3 text-sm text-brass-text">Only the Treasurer proposes formula changes. Switch role from the menu at top right.</p>}

          <Card>
            <CardHeader title="How maintenance is worked out" eyebrow="Step 1" icon={Landmark} />
            <div className="space-y-3 p-5 sm:p-6">
              <div role="radiogroup" aria-label="Billing method" className="space-y-2">
                {METHODS.map((m) => (
                  <label key={m.id} className={cx("flex cursor-pointer items-start gap-3 rounded-lg border p-4", shownMethod === m.id ? "border-forest bg-forest-tint/40" : "border-mist bg-white", !canEdit && "cursor-default")}>
                    <input type="radio" name="method" value={m.id} checked={shownMethod === m.id} disabled={!canEdit} onChange={() => setMethod(m.id)} className="mt-1 accent-forest" />
                    <span>
                      <span className="flex flex-wrap items-center gap-2 font-semibold">
                        {m.title}
                        {savedFormula.method === m.id && <Chip tone="info" icon={false}>In use now</Chip>}
                      </span>
                      <span className="block text-sm text-muted">{m.body}</span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                {shownMethod !== "flat" && <MoneyField id="perSqFt" label="Rate per sq ft" hint="Of carpet area, per month" value={shownDraft.perSqFt} error={errors.perSqFt} disabled={!canEdit} onChange={set("perSqFt")} />}
                {shownMethod === "hybrid" && <MoneyField id="fixedLevy" label="Fixed levy" hint="Per flat, per month" value={shownDraft.fixedLevy} error={errors.fixedLevy} disabled={!canEdit} onChange={set("fixedLevy")} />}
                {shownMethod === "flat" && <MoneyField id="flatRate" label="Flat rate" hint="Every flat, per month" value={shownDraft.flatRate} error={errors.flatRate} disabled={!canEdit} onChange={set("flatRate")} />}
                <MoneyField id="sinkingFund" label="Sinking fund" hint="Per flat, per month. ₹0 for none" value={shownDraft.sinkingFund} error={errors.sinkingFund} disabled={!canEdit} onChange={set("sinkingFund")} />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Late fee" eyebrow="Step 2" icon={Percent} />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <MoneyField id="graceDays" label="Grace period" hint="Days after the due date (the 20th)" value={shownDraft.graceDays} error={errors.graceDays} disabled={!canEdit} onChange={set("graceDays")} suffix="days" />
              <MoneyField id="lateFeeAnnualPct" label="Late fee rate" hint="Simple interest on the overdue amount" value={shownDraft.lateFeeAnnualPct} error={errors.lateFeeAnnualPct} disabled={!canEdit} onChange={set("lateFeeAnnualPct")} suffix="% a year" />
              <p className="num rounded-lg bg-panel p-3 text-sm sm:col-span-2">
                Example: a {formatINR(paise(990000))} bill left unpaid for 30 days after the {proposed.graceDays}-day grace period carries a late fee of <strong>{formatINR(lateExample)}</strong>, added to the next bill.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Reminders and follow-up" eyebrow="Step 3 · follows the late-fee settings" icon={BellRing} />
            <ol className="divide-y divide-mist">
              {[
                { icon: Clock, when: "3 days before the due date", what: "Reminder with the bill and a payment link", chip: <Chip tone="info" icon={false}>Automatic</Chip> },
                { icon: FileText, when: "Due date, the 20th", what: "Due-today reminder to flats that have not paid", chip: <Chip tone="info" icon={false}>Automatic</Chip> },
                { icon: Percent, when: `Day ${proposed.graceDays} after the due date`, what: `Grace period ends. Late fee at ${proposed.lateFeeAnnualPct}% a year starts`, chip: <Chip tone="info" icon={false}>Automatic</Chip> },
                { icon: Gavel, when: "61 days overdue", what: "Formal notice, signed by the Secretary", chip: <Chip tone="pending">Committee signs</Chip> },
                { icon: CircleAlert, when: "Over 90 days", what: "Escalated to the Secretary for a decision under the bye-laws", chip: <Chip tone="pending">Committee decides</Chip> },
              ].map((s) => (
                <li key={s.when} className="flex items-start gap-3 px-5 py-3.5 sm:px-6">
                  <s.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-forest" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{s.when}</p>
                    <p className="text-sm text-muted">{s.what}</p>
                  </div>
                  {s.chip}
                </li>
              ))}
            </ol>
            <p className="border-t border-mist px-5 py-3 text-xs text-muted sm:px-6">Editing the reminder schedule comes in a later version.</p>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-6 lg:sticky lg:top-24">
            <Card>
              <CardHeader title="Preview" eyebrow={dirty || locked ? "Current compared with proposed" : "Current formula"} />
              <ul className="divide-y divide-mist">
                {previewFlats.map((p) => {
                  const now = breakdownFor(savedFormula, p.sqft);
                  const then = breakdownFor(proposed, p.sqft);
                  return (
                    <li key={p.sqft} className="px-5 py-4 sm:px-6">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{p.label} · <span className="num">{p.sqft.toLocaleString("en-IN")} sq ft</span></p>
                          <p className="num text-xs text-muted">
                            {proposed.method !== "flat" && <>Area {formatINR(then.area)}</>}
                            {then.fixed > 0 && <>{proposed.method !== "flat" ? " + " : ""}{proposed.method === "flat" ? "Flat rate" : "levy"} {formatINR(then.fixed)}</>}
                            {then.sinking > 0 && <> + sinking fund {formatINR(then.sinking)}</>}
                          </p>
                        </div>
                        <div className="text-right">
                          <Money value={then.total} className="font-serif text-2xl" />
                          <p className="text-[11px] text-muted">a month</p>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {(dirty || locked) && <><span className="num text-xs text-muted">Now {formatINR(now.total)}</span><Delta from={now.total} to={then.total} /></>}
                        {then.total > GST_CHECK_ABOVE && <Chip tone="pending" icon={CircleAlert}>Above ₹7,500: GST check (draft)</Chip>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <section className="rounded-lg bg-forest p-5 text-white sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-white/75">All {society.flats} flats, per month</p>
              <p className="num mt-1 font-serif text-[36px] leading-[44px]">{formatINR(next.total)}</p>
              {(dirty || locked) && next.total !== current.total && (
                <p className="num text-sm text-white/85">
                  Now {formatINR(current.total)} · {next.total > current.total ? "up" : "down"} {formatINR(paise(Math.abs(next.total - current.total)))} a month, {formatINR(paise(Math.abs(next.total - current.total) * 12))} a year
                </p>
              )}
              <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/20" aria-hidden>
                <span className="bg-white" style={{ width: `${percent(next.area, next.total)}%` }} />
                <span className="bg-brass" style={{ width: `${percent(next.fixed, next.total)}%` }} />
                <span className="bg-forest-tint" style={{ width: `${percent(next.sinking, next.total)}%` }} />
              </div>
              <ul className="num mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/85">
                {next.area > 0 && <li>Area {percent(next.area, next.total)}%</li>}
                {next.fixed > 0 && <li>{proposed.method === "flat" ? "Flat rate" : "Fixed levy"} {percent(next.fixed, next.total)}%</li>}
                {next.sinking > 0 && <li>Sinking fund {percent(next.sinking, next.total)}%</li>}
              </ul>
              <p className="mt-3 text-xs text-white/75">Worked out from the society&apos;s mix of {society.flats} flats by carpet area.</p>
            </section>

            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-xl">GST on maintenance</h2>
                <Chip tone="pending">Draft · awaiting CA</Chip>
              </div>
              <p className="mt-2 text-sm text-muted">
                Draft rule: GST may apply where a member&apos;s maintenance is above ₹7,500 a month and the society&apos;s annual turnover is above ₹20 lakh. Steward flags these flats but does not add any GST until {people.ca.name} confirms the rule for this society, including how the amount above the limit is treated.
              </p>
            </Card>
          </div>
        </div>
      </div>

      {canEdit && (
        <div className={cx("z-20 mt-6 rounded-lg border border-mist bg-white p-4", (dirty || !formula) && "sticky bottom-[calc(var(--nav-h)+0.5rem)] lg:bottom-4")}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              {!formula ? <span className="font-semibold text-brick">Fix the highlighted fields to see the preview.</span>
                : dirty ? <><span className="num font-semibold text-charcoal">{changes.length} {changes.length === 1 ? "change" : "changes"}</span> · would apply from the {NEXT_CYCLE.label}, after a second office-bearer approves.</>
                : "No changes. Edit any value to see its effect on every flat."}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="secondary" icon={RotateCcw} disabled={!dirty && !!formula} onClick={resetForm}>Reset</Button>
              <Button icon={Send} disabled={!dirty} onClick={() => setProposing(true)}>Propose change</Button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4"><PrototypeNote>the flat mix and limits are sample data. Changing the formula here never alters bills already issued.</PrototypeNote></div>

      {proposing && formula && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/50 sm:items-center sm:p-6" onClick={() => setProposing(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="propose-title" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-mist bg-white p-6 sm:max-w-lg sm:rounded-lg">
            <div className="flex items-start justify-between">
              <h2 id="propose-title" className="font-serif text-2xl">Propose this change?</h2>
              <button type="button" aria-label="Close" onClick={() => setProposing(false)} className="-m-2 rounded-lg p-2 hover:bg-panel"><X className="size-5" /></button>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {changes.map((c) => <li key={c.label} className="num rounded-lg bg-panel px-3 py-2"><span className="text-muted">{c.label}: </span>{c.from} → <strong>{c.to}</strong></li>)}
            </ul>
            <p className="num mt-3 text-sm">All {society.flats} flats: {formatINR(current.total)} → <strong>{formatINR(next.total)}</strong> a month.</p>
            <ul className="mt-3 space-y-1.5 text-xs text-muted">
              <li>Applies from the {NEXT_CYCLE.label} ({formatDate(NEXT_CYCLE.date)}) once approved.</li>
              <li>A second office-bearer approves it with a step-up check. You cannot approve your own proposal.</li>
              {needsGeneralBody(savedFormula, formula) && <li className="text-brass-text">The general body must ratify it at its next meeting (sample rule: confirm against the bye-laws).</li>}
            </ul>
            <label htmlFor="reason" className="mt-4 block text-sm font-semibold">Reason for the change</label>
            <textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="For example: lift AMC and security costs rose 9% this year" className="mt-1 w-full rounded-lg border border-mist bg-ivory p-3 text-sm focus:border-forest focus:outline-none" />
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setProposing(false)}>Cancel</Button>
              <Button icon={Send} disabled={!reason.trim()} onClick={() => { proposeFormula(formula, reason); setProposing(false); setReason(""); }}>Propose</Button>
            </div>
          </div>
        </div>
      )}

      <StepUpDialog
        open={approving}
        label="Billing rule change"
        title="Approve the new billing formula"
        confirmLabel="Confirm and approve"
        doneTitle="Formula change approved"
        doneBody={<>It takes effect with the {NEXT_CYCLE.label}. The December run is unchanged.</>}
        onConfirm={approveFormula}
        onClose={() => setApproving(false)}
      >
        <p className="text-sm text-muted">This changes every flat&apos;s bill, so it needs a fresh check. Approving it approves only this change.</p>
        <div className="mt-4 rounded-lg bg-panel p-4 text-sm">
          <ul className="space-y-1.5">
            {propChanges.map((c) => <li key={c.label} className="num"><span className="text-muted">{c.label}: </span>{c.from} → <strong>{c.to}</strong></li>)}
          </ul>
          {formulaProposal && <p className="num mt-3 border-t border-mist pt-3">All {society.flats} flats: {formatINR(current.total)} → <strong>{formatINR(societyTotals(formulaProposal.formula).total)}</strong> a month</p>}
          {formulaProposal && <p className="mt-2 text-xs text-muted">Proposed by {people[formulaProposal.proposedBy].name}: {formulaProposal.reason}</p>}
        </div>
      </StepUpDialog>
    </>
  );
}
