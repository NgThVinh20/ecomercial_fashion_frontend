// Kiểu dữ liệu trả về từ các API công khai của backend (sản phẩm, danh mục, shop, voucher, đánh giá).
// Số tiền kiểu Decimal được backend trả dạng chuỗi.

export type Money = string;

export type ShopLite = { id_shop: number; shop_name: string; slug: string; province?: string | null };

export type ProvinceCount = { province: string; shop_count: number };

export type ProductListItem = {
  id_product: number;
  product_name: string;
  image: string | null;
  min_price: Money | null;
  max_price: Money | null;
  sold_count: number;
  is_featured: boolean;
  created_at: string;
  rating_avg: Money;
  rating_count: number;
  shop: ShopLite;
};

export type Sku = {
  id_sku: number;
  size: string;
  color: string;
  price: Money;
  stock: number;
  image_url: string | null;
  is_active: boolean;
};

export type ProductDetail = {
  id_product: number;
  product_name: string;
  description: string | null;
  attributes: Record<string, string> | null;
  images: string[];
  min_price: Money | null;
  max_price: Money | null;
  sold_count: number;
  created_at: string;
  rating_avg: Money;
  rating_count: number;
  category: {
    id_category: number;
    category_name: string;
    path: { id_category: number; category_name: string }[];
  };
  shop: ShopLite & { description: string | null; logo_url: string | null };
  skus: Sku[];
};

export type CategoryNode = {
  id_category: number;
  category_name: string;
  level: number;
  id_categories_parent: number | null;
  children: CategoryNode[];
};

export type Voucher = {
  code: string;
  name: string;
  discount_type: "FIXED" | "PERCENT";
  discount_value: Money;
  max_discount: Money | null;
  min_order_value: Money;
  start_at: string;
  end_at: string;
  remaining: number;
};

export type ShopProfile = ShopLite & {
  description: string | null;
  created_at: string;
  logo_url: string | null;
  cover_url: string | null;
  stats: { product_count: number; total_sold: number; rating_avg: number; rating_count: number };
};

/** Thẻ shop trong kết quả tìm shop (GET /shops) */
export type ShopCard = {
  id_shop: number;
  shop_name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  province: string | null;
  created_at: string;
  stats: { product_count: number; total_sold: number; rating_avg: number; rating_count: number };
};

export type ShopCategory = { id_shop_category: number; name: string; product_count: number };

export type Review = {
  id_review: number;
  rating: number;
  comment: string | null;
  images: string[];
  size: string;
  color: string;
  created_at: string;
  reviewer: string;
};

export type ReviewSummary = {
  rating_avg: Money;
  rating_count: number;
  breakdown: Record<"1" | "2" | "3" | "4" | "5", number>;
  with_images: number;
};

export type PageMeta = { page: number; limit: number; total: number; total_pages: number };

export type ProductSort = "newest" | "best_selling" | "price_asc" | "price_desc";
