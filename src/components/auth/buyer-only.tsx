"use client";

// Trang của người mua: cần đăng nhập, vai trò CUSTOMER hoặc SELLER (ADMIN không có giỏ / đơn mua)
import { Forbidden, RequireRole } from "@/components/auth/require-role";

export function BuyerOnly({ children }: { children: React.ReactNode }) {
  return (
    <RequireRole
      roles={["CUSTOMER", "SELLER"]}
      fallback={<Forbidden message="Tài khoản quản trị không mua hàng. Hãy dùng tài khoản khách hàng." />}
    >
      {children}
    </RequireRole>
  );
}
