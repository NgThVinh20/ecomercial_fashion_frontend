import type { Metadata } from "next";
import { AdminReviews } from "./admin-reviews";

export const metadata: Metadata = { title: "Đánh giá" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function AdminReviewsPage() {
  return <AdminReviews />;
}
