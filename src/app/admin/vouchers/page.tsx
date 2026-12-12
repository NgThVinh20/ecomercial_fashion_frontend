import type { Metadata } from "next";
import { VouchersManager } from "@/components/dashboard/vouchers/vouchers-manager";

export const metadata: Metadata = { title: "Voucher sàn" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminVouchersPage() {
  return <VouchersManager scope="platform" />;
}
