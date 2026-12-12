import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, RequireRole } from "@/components/auth/require-role";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { NotSeller } from "@/components/seller/not-seller";

export const metadata: Metadata = { title: { default: "Kênh người bán", template: "%s | Kênh người bán" } };

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  // RequireRole và thanh menu đọc đường dẫn (usePathname): phải nằm trong Suspense để trang có tham số [id] dựng được
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RequireRole roles={["SELLER"]} fallback={<NotSeller />}>
        <DashboardShell section="seller">{children}</DashboardShell>
      </RequireRole>
    </Suspense>
  );
}
