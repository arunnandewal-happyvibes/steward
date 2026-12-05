"use client";

/**
 * Prototype state: who you are viewing as, approvals made in this browser, and
 * the activity they produce. Kept in the browser only (localStorage, best effort).
 * In the real product every one of these actions is checked and recorded on the server.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { approvalSeeds, approversRequired, needsStepUp, people, Role, seedActivity, type ApprovalSeed } from "./sample-data";

export type ApprovalRecord = { role: Role; method: "one-tap" | "step-up"; at: string };
export type Activity = { who: string; what: string; when: string };

type State = {
  role: Role;
  approvals: Record<string, ApprovalRecord[]>;
  activity: Activity[];
  billingPublished: boolean;
};

const initialState = (): State => ({
  role: "treasurer",
  approvals: Object.fromEntries(
    approvalSeeds.map((a) => [a.id, a.priorApprovals.map((role) => ({ role, method: "step-up" as const, at: "earlier" }))]),
  ),
  activity: seedActivity,
  billingPublished: false,
});

const KEY = "steward-prototype-v1";

function load(): State | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as State) : null;
  } catch {
    return null;
  }
}

type Ctx = State & {
  setRole: (r: Role) => void;
  approve: (id: string, method: ApprovalRecord["method"]) => void;
  publishBilling: () => void;
  reset: () => void;
};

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

  const reset = useCallback(() => setState(initialState()), []);

  const value = useMemo(() => ({ ...state, setRole, approve, publishBilling, reset }), [state, setRole, approve, publishBilling, reset]);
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
