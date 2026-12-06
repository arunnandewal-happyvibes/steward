import { duesSeeds } from "@/lib/dues";

export function generateStaticParams() {
  return duesSeeds.map((d) => ({ flat: d.flat }));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
