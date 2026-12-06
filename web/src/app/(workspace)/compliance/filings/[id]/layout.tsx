import { filings } from "@/lib/sample-data";

export function generateStaticParams() {
  return filings.map((f) => ({ id: f.id }));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
