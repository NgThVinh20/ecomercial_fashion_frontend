// API giỏ hàng (người mua: CUSTOMER, SELLER; ADMIN không có giỏ)
import { api } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";

export type CartItem = {
  id_cart_item: number;
  quantity: number;
  [key: string]: unknown;
};

export type Cart = {
  shops: { shop: { id_shop: number; shop_name: string; slug: string }; items: CartItem[]; subtotal: Money }[];
  total_quantity: number;
  total: Money;
};

export const CART_KEY = ["cart"] as const;

export const getCart = () => api<Cart>("/cart");

export const addCartItem = (id_sku: number, quantity: number) =>
  api<{ created: boolean; item: CartItem }>("/cart/items", { method: "POST", body: { id_sku, quantity } });
