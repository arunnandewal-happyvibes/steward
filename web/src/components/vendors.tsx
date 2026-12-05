"use client";

import { CalendarClock, CircleCheck, Landmark, UserPlus } from "lucide-react";
import { daysBetween } from "@/lib/format";
import { TODAY } from "@/lib/sample-data";
import { useVendorState } from "@/lib/store";
import { CONTRACT_WARN_DAYS, type Vendor } from "@/lib/vendors";
import { Chip } from "./ui";

/** Days until the contract ends, or null if there is no running contract. */
export function contractDaysLeft(v: Vendor): number | null {
  if (!v.contract || v.contract.ref === "Proposed") return null;
  return daysBetween(TODAY, v.contract.end);
}

export type VendorFlag = "new" | "bank" | "contract";

export function useVendorFlags() {
  const vs = useVendorState();
  return (v: Vendor): VendorFlag[] => {
    const flags: VendorFlag[] = [];
    if (!vs.vendorApproved(v.id)) flags.push("new");
    if (vs.bankChangePending(v.id)) flags.push("bank");
    const d = contractDaysLeft(v);
    if (d !== null && d <= CONTRACT_WARN_DAYS) flags.push("contract");
    return flags;
  };
}

/** Status chips for a vendor: always a word and an icon. */
export function VendorChips({ v, flags }: { v: Vendor; flags: VendorFlag[] }) {
  if (!flags.length) return <Chip tone="approved" icon={CircleCheck}>Active</Chip>;
  const d = contractDaysLeft(v);
  return (
    <span className="flex flex-wrap gap-1.5">
      {flags.includes("new") && <Chip tone="pending" icon={UserPlus}>New · needs approval</Chip>}
      {flags.includes("bank") && <Chip tone="pending" icon={Landmark}>Bank change pending</Chip>}
      {flags.includes("contract") && d !== null && <Chip tone="pending" icon={CalendarClock}>{d < 0 ? "Contract ended" : `Contract ends in ${d} days`}</Chip>}
    </span>
  );
}
