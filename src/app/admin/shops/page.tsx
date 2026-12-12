import type { Metadata } from "next";
import { AdminShops } from "./admin-shops";

export const metadata: Metadata = { title: "Duyệt shop" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminShopsPage() {
  return <AdminShops />;
}
