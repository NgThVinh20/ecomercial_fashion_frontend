import type { Metadata } from "next";
import { AdminProducts } from "./admin-products";

export const metadata: Metadata = { title: "Kiểm duyệt sản phẩm" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminProductsPage() {
  return <AdminProducts />;
}
