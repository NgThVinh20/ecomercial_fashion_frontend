import type { Metadata } from "next";
import { RequireRole } from "@/components/auth/require-role";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const metadata: Metadata = { title: { default: "Quản trị", template: "%s | Quản trị" } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole roles={["ADMIN"]}>
      <DashboardShell section="admin">
        {children}
      </DashboardShell>
    </RequireRole>
  );
}
