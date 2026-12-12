import type { Metadata } from "next";
import { SellerDashboard } from "./seller-dashboard";

export const metadata: Metadata = { title: "Bảng điều khiển" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function SellerHomePage() {
  return <SellerDashboard />;
}
