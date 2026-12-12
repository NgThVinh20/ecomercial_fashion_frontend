// API giỏ hàng (người mua: CUSTOMER, SELLER; ADMIN không có giỏ)
import { api } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";

export type UnavailableReason =
  | "SHOP_UNAVAILABLE"
  | "PRODUCT_UNAVAILABLE"
  | "SKU_INACTIVE"
  | "OUT_OF_STOCK"
  | "INSUFFICIENT_STOCK";

export const UNAVAILABLE_LABEL: Record<UnavailableReason, string> = {
  SHOP_UNAVAILABLE: "Shop tạm ngừng bán",
  PRODUCT_UNAVAILABLE: "Sản phẩm không còn bán",
  SKU_INACTIVE: "Phân loại này đã ngừng bán",
  OUT_OF_STOCK: "Hết hàng",
  INSUFFICIENT_STOCK: "Không đủ hàng, hãy giảm số lượng",
};

export type CartItem = {
  id_cart_item: number;
  quantity: number;
  sku: { id_sku: number; size: string; color: string; price: Money; stock: number; image_url: string | null };
  product: { id_product: number; product_name: string; image: string | null };
  line_total: Money;
  available: boolean;
  unavailable_reason: UnavailableReason | null;
};

export type CartShop = {
  shop: { id_shop: number; shop_name: string; slug: string };
  items: CartItem[];
  subtotal: Money;
};

export type Cart = { shops: CartShop[]; total_quantity: number; total: Money };

export const CART_KEY = ["cart"] as const;

export const getCart = () => api<Cart>("/cart");

export const addCartItem = (id_sku: number, quantity: number) =>
  api<CartItem>("/cart/items", { method: "POST", body: { id_sku, quantity } });

/** Đổi số lượng hoặc đổi sang biến thể khác (màu / size) của cùng sản phẩm */
export const updateCartItem = (id: number, body: { quantity?: number; id_sku?: number }) =>
  api<CartItem>(`/cart/items/${id}`, { method: "PATCH", body });

export const removeCartItem = (id: number) => api<void>(`/cart/items/${id}`, { method: "DELETE" });
