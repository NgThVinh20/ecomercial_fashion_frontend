import type { Metadata } from "next";
import { AdminWithdrawals } from "./admin-withdrawals";

export const metadata: Metadata = { title: "Duyệt rút tiền" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminWithdrawalsPage() {
  return <AdminWithdrawals />;
}
