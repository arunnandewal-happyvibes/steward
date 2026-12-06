"use client";

/**
 * Prototype state: who you are viewing as, approvals made in this browser, and
 * the activity they produce. Kept in the browser only (localStorage, best effort).
 * In the real product every one of these actions is checked and recorded on the server.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { unmatchedCredits, CYCLE_CREDITS, type LedgerHead } from "./bank";
import { type Formula } from "./billing";
import { buildFlat, duesSeeds, seedNotes, summarise, type AppliedPayment } from "./dues";
import { sumPaise } from "./format";
import { approvalSeeds, approversRequired, filings, needsStepUp, people, Role, seedActivity, TODAY, type ApprovalSeed, type Filing } from "./sample-data";
import { bankChangeSeeds, vendorById } from "./vendors";
import { CAPTURE_SLOTS } from "./site";

export type ApprovalRecord = { role: Role; method: "one-tap" | "step-up"; at: string };
export type Activity = { who: string; what: string; when: string };
export type DuesAction = { kind: "reminder" | "notice" | "escalated"; by: string; at: string };
export type Resolution = { target: { type: "flat"; flat: string } | { type: "head"; head: LedgerHead }; by: string; at: string };
export type Note = { who: string; date: string; text: string };
export type Signoff = { role: Role; at: string };
export type Query = { who: string; at: string; text: string };
export type CaptureInput = Pick<ApprovalSeed, "vendorId" | "item" | "detail" | "amount" | "invoice" | "invoiceDate" | "due" | "budgetHead"> & { varianceReason?: string };
export type FilingAction = { approvedBy?: Signoff; filed?: { on: string; proof: string } };
export type FormulaProposal = {
  formula: Formula;
  reason: string;
  proposedBy: Role;
  proposedAt: string;
  approvedBy?: { role: Role; at: string };
};

type State = {
  role: Role;
  approvals: Record<string, ApprovalRecord[]>;
  activity: Activity[];
  billingPublished: boolean;
  duesActions: Record<string, DuesAction>;
  resolutions: Record<string, Resolution>;
  followUps: Record<string, string>;
  notes: Record<string, Note[]>;
  formulaProposal: FormulaProposal | null;
  capturedBills: ApprovalSeed[];
  queries: Record<string, Query[]>;
  bankChangeApprovals: Record<string, Signoff>;
  vendorApprovals: Record<string, Signoff>;
  filingActions: Record<string, FilingAction>;
  /** Closed accounting periods ("2026-11") and who closed them. */
  closedPeriods: Record<string, Signoff>;
};

const initialState = (): State => ({
  role: "treasurer",
  approvals: Object.fromEntries(
    approvalSeeds.map((a) => [a.id, a.priorApprovals.map((role) => ({ role, method: "step-up" as const, at: "earlier" }))]),
  ),
  activity: seedActivity,
  billingPublished: false,
  duesActions: {},
  resolutions: {},
  followUps: {},
  notes: seedNotes,
  formulaProposal: null,
  capturedBills: [],
  queries: {},
  bankChangeApprovals: {},
  vendorApprovals: {},
  filingActions: {},
  closedPeriods: {},
});

const KEY = "steward-prototype-v2";

function load(): State | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    // Merge over a fresh state so data saved by an older prototype version still loads.
    return raw ? { ...initialState(), ...(JSON.parse(raw) as Partial<State>) } : null;
  } catch {
    return null;
  }
}

type Ctx = State & {
  setRole: (r: Role) => void;
  approve: (id: string, method: ApprovalRecord["method"]) => void;
  publishBilling: () => void;
  duesAction: (flats: string[], kind: DuesAction["kind"]) => void;
  resolve: (id: string, target: Resolution["target"]) => void;
  followUp: (id: string, what: string) => void;
  addNote: (flat: string, text: string) => void;
  proposeFormula: (formula: Formula, reason: string) => void;
  approveFormula: () => void;
  withdrawFormula: () => void;
  captureBill: (input: CaptureInput) => string | null;
  raiseQuery: (id: string, text: string) => void;
  approveBankChange: (vendorId: string) => void;
  approveVendor: (vendorId: string) => void;
  approveFilingPayment: (id: string) => void;
  simulateFiling: (id: string) => void;
  closePeriod: (period: string, label: string) => void;
  reset: () => void;
};

const now = () => `Today, ${new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
const fmt = (p: number) => `₹${new Intl.NumberFormat("en-IN").format(p / 100)}`;

const StoreContext = createContext<Ctx | null>(null);

export function ProtoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  useEffect(() => {
    const saved = load();
    if (saved) setState(saved);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage blocked: the prototype still works for this visit */
    }
  }, [state]);

  const setRole = useCallback((role: Role) => setState((s) => ({ ...s, role })), []);

  const approve = useCallback((id: string, method: ApprovalRecord["method"]) => {
    setState((s) => {
      const seed = [...approvalSeeds, ...s.capturedBills].find((a) => a.id === id);
      const done = s.approvals[id] ?? [];
      // Separation of duties: whoever captured a bill cannot approve it.
      if (!seed || seed.requestedRole === s.role || done.some((r) => r.role === s.role) || done.length >= approversRequired(seed.amount)) return s;
      const time = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
      const who = people[s.role].name;
      const complete = done.length + 1 >= approversRequired(seed.amount);
      return {
        ...s,
        approvals: { ...s.approvals, [id]: [...done, { role: s.role, method, at: `Today, ${time}` }] },
        activity: [
          {
            who,
            what: `approved ${seed.vendor} (${seed.item})${method === "step-up" ? " with a step-up check" : ""}${complete ? "" : ", awaiting a second approver"}`,
            when: `Today, ${time}`,
          },
          ...s.activity,
        ],
      };
    });
  }, []);

  const publishBilling = useCallback(() => {
    setState((s) => ({
      ...s,
      billingPublished: true,
      activity: [{ who: people[s.role].name, what: "published the December 2026 billing run to 320 flats", when: "Just now" }, ...s.activity],
    }));
  }, []);

  const duesAction = useCallback((flats: string[], kind: DuesAction["kind"]) => {
    if (!flats.length) return;
    setState((s) => {
      const who = people[s.role].name;
      const at = now();
      const list = flats.length === 1 ? `flat ${flats[0]}` : `${flats.length} flats`;
      const what = kind === "reminder" ? `sent a payment reminder to ${list}` : kind === "notice" ? `queued a formal notice for ${list}, for the Secretary's signature` : `escalated ${list} to the Secretary`;
      return {
        ...s,
        duesActions: { ...s.duesActions, ...Object.fromEntries(flats.map((f) => [f, { kind, by: who, at }])) },
        activity: [{ who, what, when: at }, ...s.activity],
      };
    });
  }, []);

  const resolve = useCallback((id: string, target: Resolution["target"]) => {
    setState((s) => {
      const entry = unmatchedCredits.find((u) => u.id === id);
      if (!entry || s.resolutions[id]) return s;
      const who = people[s.role].name;
      const at = now();
      const where = target.type === "flat" ? `flat ${target.flat}` : target.head;
      return {
        ...s,
        resolutions: { ...s.resolutions, [id]: { target, by: who, at } },
        activity: [{ who, what: `assigned a ${fmt(entry.amount)} bank credit to ${where}`, when: at }, ...s.activity],
      };
    });
  }, []);

  const followUp = useCallback((id: string, what: string) => {
    setState((s) => ({
      ...s,
      followUps: { ...s.followUps, [id]: `${what} · ${people[s.role].name}, ${now().replace("Today, ", "today ")}` },
      activity: [{ who: people[s.role].name, what: what.charAt(0).toLowerCase() + what.slice(1), when: now() }, ...s.activity],
    }));
  }, []);

  const addNote = useCallback((flat: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((s) => {
      const who = `${people[s.role].name} (${people[s.role].role})`;
      return {
        ...s,
        notes: { ...s.notes, [flat]: [{ who, date: TODAY, text: clean }, ...(s.notes[flat] ?? [])] },
        activity: [{ who: people[s.role].name, what: `added a committee note on flat ${flat}`, when: now() }, ...s.activity],
      };
    });
  }, []);

  const proposeFormula = useCallback((formula: Formula, reason: string) => {
    setState((s) => {
      if (s.role !== "treasurer" || s.formulaProposal) return s;
      const at = now();
      return {
        ...s,
        formulaProposal: { formula, reason: reason.trim(), proposedBy: s.role, proposedAt: at },
        activity: [{ who: people[s.role].name, what: "proposed a change to the billing formula, awaiting a second office-bearer", when: at }, ...s.activity],
      };
    });
  }, []);

  const approveFormula = useCallback(() => {
    setState((s) => {
      const p = s.formulaProposal;
      // Separation of duties: the proposer cannot approve their own change.
      if (!p || p.approvedBy || p.proposedBy === s.role) return s;
      const at = now();
      return {
        ...s,
        formulaProposal: { ...p, approvedBy: { role: s.role, at } },
        activity: [{ who: people[s.role].name, what: "approved the billing formula change with a step-up check, from the January 2027 bill", when: at }, ...s.activity],
      };
    });
  }, []);

  const withdrawFormula = useCallback(() => {
    setState((s) => {
      if (!s.formulaProposal || s.formulaProposal.approvedBy || s.formulaProposal.proposedBy !== s.role) return s;
      return { ...s, formulaProposal: null, activity: [{ who: people[s.role].name, what: "withdrew the proposed billing formula change", when: now() }, ...s.activity] };
    });
  }, []);

  const captureBill = useCallback((input: CaptureInput) => {
    const v = vendorById(input.vendorId);
    if (!v) return null;
    // Sequential ids, so every captured bill has a page built ahead of time (see CAPTURE_SLOTS).
    const n = stateRef.current.capturedBills.length + 1;
    if (n > CAPTURE_SLOTS) return null;
    const id = `cap-${n}`;
    setState((s) => {
      if (v.status === "new" && !s.vendorApprovals[v.id]) return s;
      const who = people[s.role];
      const bill: ApprovalSeed = {
        ...input,
        id,
        vendor: v.name,
        capturedOn: TODAY,
        check: "Captured in the committee workspace",
        requestedBy: `${who.name} (${who.role})`,
        requestedRole: s.role,
        reviewedBy: "Kavya (Steward accountant) will check it today",
        priorApprovals: [],
      };
      return {
        ...s,
        capturedBills: [bill, ...s.capturedBills],
        approvals: { ...s.approvals, [id]: [] },
        activity: [{ who: who.name, what: `captured a ${fmt(input.amount)} bill from ${v.name} (${input.invoice})`, when: now() }, ...s.activity],
      };
    });
    return id;
  }, []);

  const raiseQuery = useCallback((id: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((s) => {
      const bill = [...approvalSeeds, ...s.capturedBills].find((a) => a.id === id);
      if (!bill) return s;
      const who = `${people[s.role].name} (${people[s.role].role})`;
      return {
        ...s,
        queries: { ...s.queries, [id]: [...(s.queries[id] ?? []), { who, at: now(), text: clean }] },
        activity: [{ who: people[s.role].name, what: `sent a query on the ${bill.vendor} bill to Kavya`, when: now() }, ...s.activity],
      };
    });
  }, []);

  const approveBankChange = useCallback((vendorId: string) => {
    setState((s) => {
      const change = bankChangeSeeds.find((c) => c.vendorId === vendorId);
      if (!change || s.bankChangeApprovals[vendorId]) return s;
      const at = now();
      const v = vendorById(vendorId);
      return {
        ...s,
        bankChangeApprovals: { ...s.bankChangeApprovals, [vendorId]: { role: s.role, at } },
        activity: [{ who: people[s.role].name, what: `approved new bank details for ${v?.name} with a step-up check; other office-bearers notified`, when: at }, ...s.activity],
      };
    });
  }, []);

  const approveVendor = useCallback((vendorId: string) => {
    setState((s) => {
      const v = vendorById(vendorId);
      if (!v || v.status !== "new" || s.vendorApprovals[vendorId]) return s;
      const at = now();
      return {
        ...s,
        vendorApprovals: { ...s.vendorApprovals, [vendorId]: { role: s.role, at } },
        activity: [{ who: people[s.role].name, what: `approved ${v.name} as a new vendor with a step-up check`, when: at }, ...s.activity],
      };
    });
  }, []);

  const approveFilingPayment = useCallback((id: string) => {
    setState((s) => {
      const f = filings.find((x) => x.id === id);
      if (!f || f.status !== "pending" || s.filingActions[id]?.approvedBy) return s;
      const at = now();
      return {
        ...s,
        filingActions: { ...s.filingActions, [id]: { ...s.filingActions[id], approvedBy: { role: s.role, at } } },
        activity: [{ who: people[s.role].name, what: `approved payment of ${f.name}${f.amount ? ` (${fmt(f.amount)})` : ""}`, when: at }, ...s.activity],
      };
    });
  }, []);

  /** Prototype only: stands in for the Steward team paying, filing and uploading the proof. */
  const simulateFiling = useCallback((id: string) => {
    setState((s) => {
      const f = filings.find((x) => x.id === id);
      if (!f || !s.filingActions[id]?.approvedBy || s.filingActions[id]?.filed) return s;
      const proof = f.kind === "tds" ? "Challan 281 counterfoil (sample)" : f.kind === "payroll" ? "EPFO and ESIC payment receipts (sample)" : "Acknowledgement (sample)";
      return {
        ...s,
        filingActions: { ...s.filingActions, [id]: { ...s.filingActions[id], filed: { on: TODAY, proof } } },
        activity: [{ who: "Kavya", what: `paid ${f.name} and filed the proof in the vault`, when: now() }, ...s.activity],
      };
    });
  }, []);

  const closePeriod = useCallback((period: string, label: string) => {
    setState((s) => {
      if (s.role !== "treasurer" || s.closedPeriods[period]) return s;
      const at = now();
      return {
        ...s,
        closedPeriods: { ...s.closedPeriods, [period]: { role: s.role, at } },
        activity: [{ who: people[s.role].name, what: `approved the ${label} report with a step-up check and closed the period`, when: at }, ...s.activity],
      };
    });
  }, []);

  const reset = useCallback(() => setState(initialState()), []);

  const value = useMemo(
    () => ({ ...state, setRole, approve, publishBilling, duesAction, resolve, followUp, addNote, proposeFormula, approveFormula, withdrawFormula, captureBill, raiseQuery, approveBankChange, approveVendor, approveFilingPayment, simulateFiling, closePeriod, reset }),
    [state, setRole, approve, publishBilling, duesAction, resolve, followUp, addNote, proposeFormula, approveFormula, withdrawFormula, captureBill, raiseQuery, approveBankChange, approveVendor, approveFilingPayment, simulateFiling, closePeriod, reset],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useProto() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useProto must be used inside ProtoProvider");
  return ctx;
}

export type ApprovalView = ApprovalSeed & {
  records: ApprovalRecord[];
  required: number;
  stepUp: boolean;
  complete: boolean;
  approvedByMe: boolean;
  /** The current viewer captured this bill, so they cannot approve it. */
  requestedByMe: boolean;
  /** Payment is held: the vendor has a bank change awaiting approval. */
  held: boolean;
  queries: Query[];
};

/** Approvals with their derived status, from the current viewer's point of view. */
export function useApprovals(): { all: ApprovalView[]; pending: ApprovalView[]; waitingOnMe: ApprovalView[] } {
  const { approvals, role, capturedBills, queries, bankChangeApprovals } = useProto();
  return useMemo(() => {
    const all = [...capturedBills, ...approvalSeeds].map((seed) => {
      const records = approvals[seed.id] ?? [];
      const required = approversRequired(seed.amount);
      return {
        ...seed,
        records,
        required,
        stepUp: needsStepUp(seed.amount),
        complete: records.length >= required,
        approvedByMe: records.some((r) => r.role === role),
        requestedByMe: seed.requestedRole === role,
        held: bankChangeSeeds.some((c) => c.vendorId === seed.vendorId) && !bankChangeApprovals[seed.vendorId],
        queries: queries[seed.id] ?? [],
      };
    });
    const pending = all.filter((a) => !a.complete);
    return { all, pending, waitingOnMe: pending.filter((a) => !a.approvedByMe && !a.requestedByMe) };
  }, [approvals, role, capturedBills, queries, bankChangeApprovals]);
}

/** Payments applied to flats from confirmed bank matches. */
function appliedPayments(resolutions: Record<string, Resolution>): AppliedPayment[] {
  return Object.entries(resolutions).flatMap(([id, r]) => {
    const entry = unmatchedCredits.find((u) => u.id === id);
    if (!entry || r.target.type !== "flat") return [];
    return [{ flat: r.target.flat, amount: entry.amount, date: entry.date, ref: entry.narration.split("/").slice(0, 3).join("/"), mode: entry.mode }];
  });
}

/** Every overdue flat's ledger and the society totals, including bank matches confirmed in this browser. */
export function useDues() {
  const { resolutions } = useProto();
  return useMemo(() => {
    const applied = appliedPayments(resolutions);
    const flats = duesSeeds.map((seed) => buildFlat(seed, applied.filter((p) => p.flat === seed.flat)));
    return { flats, ...summarise(flats) };
  }, [resolutions]);
}

export function useReconciliation() {
  const { resolutions } = useProto();
  return useMemo(() => {
    const pending = unmatchedCredits.filter((u) => !resolutions[u.id]);
    const resolved = unmatchedCredits.filter((u) => resolutions[u.id]).map((u) => ({ ...u, resolution: resolutions[u.id] }));
    return {
      pending,
      resolved,
      total: CYCLE_CREDITS,
      matched: CYCLE_CREDITS - pending.length,
      pendingAmount: sumPaise(pending.map((u) => u.amount)),
    };
  }, [resolutions]);
}

/** Vendor status as of now, including approvals made in this browser. */
export function useVendorState() {
  const { bankChangeApprovals, vendorApprovals } = useProto();
  return useMemo(
    () => ({
      bankChangePending: (id: string) => bankChangeSeeds.some((c) => c.vendorId === id) && !bankChangeApprovals[id],
      bankChange: (id: string) => bankChangeSeeds.find((c) => c.vendorId === id),
      bankChangeApproval: (id: string) => bankChangeApprovals[id],
      vendorApproved: (id: string) => vendorById(id)?.status !== "new" || !!vendorApprovals[id],
      vendorApproval: (id: string) => vendorApprovals[id],
    }),
    [bankChangeApprovals, vendorApprovals],
  );
}

export type FilingView = Filing & { approvedBy?: Signoff };

/** Filings with sign-offs and filings made in this browser applied. */
export function useFilings(): FilingView[] {
  const { filingActions } = useProto();
  return useMemo(
    () =>
      filings.map((f) => {
        const a = filingActions[f.id];
        if (!a) return f;
        if (a.filed) return { ...f, status: "filed" as const, filedOn: a.filed.on, proof: a.filed.proof, approvedBy: a.approvedBy };
        return { ...f, status: "approved" as const, approvedBy: a.approvedBy };
      }),
    [filingActions],
  );
}
