import type { Role } from "@/lib/api/auth";

export const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: "Khách hàng",
  SELLER: "Người bán",
  ADMIN: "Quản trị viên",
};

// Trang mặc định sau khi đăng nhập
export function homeOf(role: Role) {
  return role === "ADMIN" ? "/admin" : "/";
}

// Chỉ chấp nhận đường dẫn nội bộ cho ?next= (chặn chuyển hướng sang trang web khác)
export function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}
