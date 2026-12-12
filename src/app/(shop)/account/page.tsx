import type { Metadata } from "next";
import { RequireRole } from "@/components/auth/require-role";
import { AccountView } from "./account-view";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AccountPage() {
  return (
    <RequireRole>
      <AccountView />
    </RequireRole>
  );
}
