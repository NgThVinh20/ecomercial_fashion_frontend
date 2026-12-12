// API đánh giá của người mua: dòng hàng chờ đánh giá, đánh giá của tôi, viết đánh giá
import { api, apiRaw, type Paginated } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";

export const MAX_REVIEW_IMAGES = 5;

export type PendingReviewItem = {
  id_sub_order_item: number;
  id_product: number;
  product_name: string;
  image_url: string | null;
  size: string;
  color: string;
  quantity: number;
  unit_price: Money;
  sub_order: {
    id_sub_order: number;
    sub_order_code: string;
    completed_at: string | null;
    shop: { shop_name: string; slug: string };
  };
};

export type MyReview = {
  id_review: number;
  id_sub_order_item: number;
  rating: number;
  comment: string | null;
  images: string[];
  size: string;
  color: string;
  status: "VISIBLE" | "HIDDEN";
  hidden_reason: string | null;
  created_at: string;
  product: { id_product: number; product_name: string; image: string | null };
};

export const listPendingReviews = (page = 1) =>
  apiRaw<Paginated<PendingReviewItem>>("/reviews/pending", { query: { page, limit: 10 } });

export const listMyReviews = (page = 1) =>
  apiRaw<Paginated<MyReview>>("/reviews/me", { query: { page, limit: 10 } });

/** Gửi multipart: id_sub_order_item, rating, comment, images (tối đa 5 ảnh) */
export function createReview(input: { id_sub_order_item: number; rating: number; comment?: string; images: File[] }) {
  const form = new FormData();
  form.append("id_sub_order_item", String(input.id_sub_order_item));
  form.append("rating", String(input.rating));
  if (input.comment?.trim()) form.append("comment", input.comment.trim());
  input.images.forEach((f) => form.append("images", f));
  return api<MyReview>("/reviews", { method: "POST", body: form });
}
