import type { Metadata } from "next";
import { RequireRole } from "@/components/auth/require-role";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { NotSeller } from "@/components/seller/not-seller";

export const metadata: Metadata = { title: { default: "Kênh người bán", template: "%s | Kênh người bán" } };

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole roles={["SELLER"]} fallback={<NotSeller />}>
      <DashboardShell section="seller">
        {children}
      </DashboardShell>
    </RequireRole>
  );
}
