// Vận chuyển: phương thức (admin cấu hình), loại hàng, hiển thị cân nặng, thời gian giao
import { api } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";

export type GoodsType = "NORMAL" | "FRAGILE" | "BULKY";

export const GOODS_TYPE: Record<GoodsType, string> = {
  NORMAL: "Hàng thường",
  FRAGILE: "Dễ vỡ",
  BULKY: "Cồng kềnh",
};

export const GOODS_TYPE_HINT: Record<GoodsType, string> = {
  NORMAL: "Quần áo, đồ vải thông thường",
  FRAGILE: "Phụ kiện, túi cứng, đồ có chi tiết dễ hỏng: tính phụ phí",
  BULKY: "Áo khoác dày, hoodie, kiện lớn: tính phụ phí",
};

/** Thông tin vận chuyển chụp trên đơn con (đơn cũ trước khi có tính năng này có thể null) */
export type ShippingInfo = {
  shipping_method_name: string | null;
  est_days_min: number | null;
  est_days_max: number | null;
  parcel_weight_g: number | null;
  parcel_chargeable_g: number | null;
  parcel_length_cm: number | null;
  parcel_width_cm: number | null;
  parcel_height_cm: number | null;
  goods_type: GoodsType | null;
};

export type PickupInfo = {
  pickup_name: string | null;
  pickup_phone: string | null;
  pickup_address: string | null;
};

export function formatWeight(g: number | null | undefined) {
  if (g === null || g === undefined) return "";
  return g >= 1000 ? `${Number((g / 1000).toFixed(2))} kg` : `${g} g`;
}

/** Ngày giao dự kiến của đơn đang giao: ngày giao hàng cho đơn vị vận chuyển + số ngày dự kiến của phương thức */
export function expectedDelivery(shippedAt: string | null | undefined, min: number | null, max: number | null) {
  if (!shippedAt || min === null || max === null) return null;
  const base = new Date(shippedAt);
  const from = new Date(base);
  from.setDate(from.getDate() + min);
  const to = new Date(base);
  to.setDate(to.getDate() + max);
  return { from, to, overdue: Date.now() > endOfDay(to).getTime() };
}

function endOfDay(d: Date) {
  const e = new Date(d);
  e.setHours(23, 59, 59, 999);
  return e;
}

export function formatEta(min: number | null | undefined, max: number | null | undefined) {
  if (min === null || min === undefined || max === null || max === undefined) return "";
  return min === max ? `${min} ngày` : `${min}-${max} ngày`;
}

// ---------------- Admin: phương thức vận chuyển ----------------
export type ShippingMethod = {
  id_shipping_method: number;
  code: string;
  name: string;
  description: string | null;
  base_fee: Money;
  base_weight_g: number;
  extra_fee_per_500g: Money;
  fragile_surcharge: Money;
  bulky_surcharge: Money;
  max_weight_g: number;
  est_days_min: number;
  est_days_max: number;
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
  used_count?: number;
};

export type ShippingMethodInput = {
  code?: string;
  name: string;
  description: string | null;
  base_fee: number;
  base_weight_g: number;
  extra_fee_per_500g: number;
  fragile_surcharge: number;
  bulky_surcharge: number;
  max_weight_g: number;
  est_days_min: number;
  est_days_max: number;
  is_active: boolean;
  is_default: boolean;
  sort_order: number;
};

const BASE = "/admin/shipping-methods";
export const listAdminShippingMethods = () => api<ShippingMethod[]>(BASE);
export const createShippingMethod = (input: ShippingMethodInput) => api<ShippingMethod>(BASE, { method: "POST", body: input });
export const updateShippingMethod = (id: number, input: Partial<Omit<ShippingMethodInput, "code">>) =>
  api<ShippingMethod>(`${BASE}/${id}`, { method: "PATCH", body: input });
export const deleteShippingMethod = (id: number) => api<void>(`${BASE}/${id}`, { method: "DELETE" });
