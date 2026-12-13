// Đọc / ghép tham số lọc sản phẩm trên URL (/products?q=&category=&min_price=&max_price=&min_rating=&province=&sort=&page=)
import type { ProductSort } from "@/lib/api/catalog-types";

export const SORTS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "best_selling", label: "Bán chạy" },
  { value: "price_asc", label: "Giá thấp đến cao" },
  { value: "price_desc", label: "Giá cao đến thấp" },
];

export type ProductFilters = {
  q?: string;
  category?: string;
  min_price?: string;
  max_price?: string;
  min_rating?: string;
  province?: string;
  sort?: string;
  page?: string;
};

const KEYS: (keyof ProductFilters)[] = ["q", "category", "min_price", "max_price", "min_rating", "province", "sort", "page"];

/** Lấy các tham số hợp lệ, bỏ chuỗi rỗng (form gửi ô trống thành "min_price=") */
export function readFilters(sp: Record<string, string | string[] | undefined>): ProductFilters {
  const out: ProductFilters = {};
  for (const k of KEYS) {
    const v = sp[k];
    const s = (Array.isArray(v) ? v[0] : v)?.trim();
    if (s) out[k] = s;
  }
  if (out.sort && !SORTS.some((x) => x.value === out.sort)) delete out.sort;
  return out;
}

/** Ghép URL mới từ bộ lọc hiện tại + thay đổi (undefined = bỏ). Đổi bộ lọc thì về trang 1. */
export function hrefWith(base: string, current: ProductFilters, change: Partial<ProductFilters>) {
  const next: ProductFilters = { ...current, ...change };
  if (!("page" in change)) delete next.page;
  const params = new URLSearchParams();
  for (const k of KEYS) {
    const v = next[k];
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
