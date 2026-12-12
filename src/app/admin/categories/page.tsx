import type { Metadata } from "next";
import { AdminCategories } from "./admin-categories";

export const metadata: Metadata = { title: "Danh mục sàn" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminCategoriesPage() {
  return <AdminCategories />;
}
