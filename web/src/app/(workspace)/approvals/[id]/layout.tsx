import { approvalSeeds } from "@/lib/sample-data";
import { CAPTURE_SLOTS } from "@/lib/site";

/** Every bill page is built ahead of time: the sample bills, plus numbered slots for bills captured in the browser. */
export function generateStaticParams() {
  return [...approvalSeeds.map((a) => ({ id: a.id })), ...Array.from({ length: CAPTURE_SLOTS }, (_, i) => ({ id: `cap-${i + 1}` }))];
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
