import { AuthGate } from "@/components/auth-gate";
import { AppShell } from "@/components/shell";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}
