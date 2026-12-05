"use client";

/**
 * Prototype state: who you are viewing as, approvals made in this browser, and
 * the activity they produce. Kept in the browser only (localStorage, best effort).
 * In the real product every one of these actions is checked and recorded on the server.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { unmatchedCredits, CYCLE_CREDITS, type LedgerHead } from "./bank";
import { type Formula } from "./billing";
import { buildFlat, duesSeeds, seedNotes, summarise, type AppliedPayment } from "./dues";
import { sumPaise } from "./format";
import { approvalSeeds, approversRequired, needsStepUp, people, Role, seedActivity, TODAY, type ApprovalSeed } from "./sample-data";

export type ApprovalRecord = { role: Role; method: "one-tap" | "step-up"; at: string };
export type Activity = { who: string; what: string; when: string };
export type DuesAction = { kind: "reminder" | "notice" | "escalated"; by: string; at: string };
export type Resolution = { target: { type: "flat"; flat: string } | { type: "head"; head: LedgerHead }; by: string; at: string };
export type Note = { who: string; date: string; text: string };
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
});

const KEY = "steward-prototype-v1";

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
  reset: () => void;
};

const now = () => `Today, ${new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
const fmt = (p: number) => `₹${new Intl.NumberFormat("en-IN").format(p / 100)}`;

const StoreContext = createContext<Ctx | null>(null);

export function ProtoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initialState);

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
      const seed = approvalSeeds.find((a) => a.id === id);
      const done = s.approvals[id] ?? [];
      if (!seed || done.some((r) => r.role === s.role) || done.length >= approversRequired(seed.amount)) return s;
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

  const reset = useCallback(() => setState(initialState()), []);

  const value = useMemo(
    () => ({ ...state, setRole, approve, publishBilling, duesAction, resolve, followUp, addNote, proposeFormula, approveFormula, withdrawFormula, reset }),
    [state, setRole, approve, publishBilling, duesAction, resolve, followUp, addNote, proposeFormula, approveFormula, withdrawFormula, reset],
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
};

/** Approvals with their derived status, from the current viewer's point of view. */
export function useApprovals(): { all: ApprovalView[]; pending: ApprovalView[]; waitingOnMe: ApprovalView[] } {
  const { approvals, role } = useProto();
  return useMemo(() => {
    const all = approvalSeeds.map((seed) => {
      const records = approvals[seed.id] ?? [];
      const required = approversRequired(seed.amount);
      return {
        ...seed,
        records,
        required,
        stepUp: needsStepUp(seed.amount),
        complete: records.length >= required,
        approvedByMe: records.some((r) => r.role === role),
      };
    });
    const pending = all.filter((a) => !a.complete);
    return { all, pending, waitingOnMe: pending.filter((a) => !a.approvedByMe) };
  }, [approvals, role]);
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
