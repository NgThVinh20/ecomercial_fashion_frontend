import type { Metadata } from "next";
import { AdminOrders } from "./admin-orders";

export const metadata: Metadata = { title: "Đơn hàng" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminOrdersPage() {
  return <AdminOrders />;
}
