import { vendors } from "@/lib/vendors";

export function generateStaticParams() {
  return vendors.map((v) => ({ id: v.id }));
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
