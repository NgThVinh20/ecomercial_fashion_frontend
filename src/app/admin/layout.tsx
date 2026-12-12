import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, RequireRole } from "@/components/auth/require-role";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const metadata: Metadata = { title: { default: "Quản trị", template: "%s | Quản trị" } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // RequireRole và thanh menu đọc đường dẫn (usePathname): phải nằm trong Suspense để trang có tham số [id] dựng được
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RequireRole roles={["ADMIN"]}>
        <DashboardShell section="admin">{children}</DashboardShell>
      </RequireRole>
    </Suspense>
  );
}
