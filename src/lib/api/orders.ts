// API đặt hàng, đơn của tôi, thanh toán VNPay (người mua)
import { api, apiRaw, type Paginated } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";
import type { GoodsType, ShippingInfo } from "@/lib/api/shipping";

export type SubOrderStatus =
  | "PENDING_PAYMENT"
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPING"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  | "RETURNED";

export type RefundStatus = "NONE" | "REQUESTED" | "APPROVED" | "PROCESSING" | "REFUNDED" | "FAILED" | "REJECTED";
export type PaymentMethod = "COD" | "VNPAY";
export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED";

type ShopLite = { id_shop: number; shop_name: string; slug: string };
type VoucherBrief = { code: string; name: string } | null;

// ---- Xem trước / đặt hàng ----
export type PreviewItem = {
  id_cart_item: number;
  id_sku: number;
  id_product: number;
  product_name: string;
  size: string;
  color: string;
  image_url: string | null;
  unit_price: Money;
  quantity: number;
  line_total: Money;
};

export type ShippingOption = {
  id_shipping_method: number;
  code: string;
  name: string;
  description: string | null;
  est_days_min: number;
  est_days_max: number;
  is_default: boolean;
  fee_total: Money | null;
  available: boolean;
  reason: string | null;
};

export type OrderPreview = {
  shops: {
    shop: ShopLite;
    items: PreviewItem[];
    items_total: Money;
    shipping_fee: Money;
    shipping: {
      method: { id_shipping_method: number | null; name: string; est_days_min: number | null; est_days_max: number | null } | null;
      pickup_address: string;
      parcel: {
        weight_g: number;
        chargeable_g: number;
        length_cm: number;
        width_cm: number;
        height_cm: number;
        goods_type: GoodsType;
      } | null;
    };
    shop_voucher: (VoucherBrief & { id_voucher: number }) | null;
    shop_discount: Money;
    platform_discount: Money;
    total: Money;
  }[];
  platform_voucher: (VoucherBrief & { id_voucher: number }) | null;
  /** Các phương thức vận chuyển đang bật kèm tổng phí cho giỏ này (rỗng nếu admin chưa cấu hình: dùng phí cố định) */
  shipping_methods: ShippingOption[];
  selected_shipping_method: number | null;
  items_total: Money;
  shipping_fee_total: Money;
  shop_discount_total: Money;
  platform_discount: Money;
  discount_total: Money;
  grand_total: Money;
};

export const previewOrder = (cart_item_ids: number[], voucher_codes: string[], id_shipping_method?: number) =>
  api<OrderPreview>("/orders/preview", { method: "POST", body: { cart_item_ids, voucher_codes, id_shipping_method } });

export type CreateOrderInput = {
  cart_item_ids: number[];
  voucher_codes: string[];
  id_shipping_method?: number;
  receiver_name: string;
  receiver_phone: string;
  shipping_address: string;
  note?: string;
  payment_method: PaymentMethod;
};

/** Đặt hàng. idempotencyKey sinh một lần cho mỗi lần mở trang thanh toán; gửi lại (mạng lỗi) dùng đúng key đó. */
export const createOrder = (input: CreateOrderInput, idempotencyKey: string) =>
  api<OrderDetail>("/orders", { method: "POST", body: input, headers: { "Idempotency-Key": idempotencyKey } });

// ---- Đơn của tôi ----
export type OrderItem = {
  id_sub_order_item: number;
  id_sku: number;
  id_product: number;
  product_name: string;
  sku_code: string;
  size: string;
  color: string;
  image_url: string | null;
  unit_price: Money;
  quantity: number;
  line_total: Money;
};

export type SubOrder = ShippingInfo & {
  id_sub_order: number;
  sub_order_code: string;
  status: SubOrderStatus;
  items_total: Money;
  shipping_fee: Money;
  shop_discount: Money;
  platform_discount: Money;
  total: Money;
  shop_voucher: VoucherBrief;
  cancel_reason: string | null;
  cancelled_by: "BUYER" | "SELLER" | "SYSTEM" | "ADMIN" | null;
  refund_status: RefundStatus;
  refund_reject_reason: string | null;
  refunded_at: string | null;
  created_at: string;
  confirmed_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  tracking_code: string | null;
  returned_at: string | null;
  return_reason: string | null;
  shop: ShopLite;
  items: OrderItem[];
};

/** Một thẻ trong danh sách "Đơn mua": đơn con kèm thông tin đơn tổng */
export type SubOrderListItem = SubOrder & {
  order: {
    id_order: number;
    order_code: string;
    payment_method: PaymentMethod;
    payment_status: PaymentStatus;
    payment_expires_at: string | null;
  };
};

export type OrderDetail = {
  id_order: number;
  order_code: string;
  receiver_name: string;
  receiver_phone: string;
  shipping_address: string;
  note: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_expires_at: string | null;
  paid_at: string | null;
  items_total: Money;
  shipping_fee_total: Money;
  discount_total: Money;
  grand_total: Money;
  platform_voucher: VoucherBrief;
  created_at: string;
  sub_orders: SubOrder[];
};

export const listMyOrders = (query: { status?: SubOrderStatus; page?: number; limit?: number }) =>
  apiRaw<Paginated<SubOrderListItem>>("/orders", { query });

export const getMyOrder = (id: number) => api<OrderDetail>(`/orders/${id}`);

export const cancelSubOrder = (id: number, reason?: string) =>
  api<OrderDetail>(`/orders/sub-orders/${id}/cancel`, { method: "PATCH", body: reason ? { reason } : {} });

export const completeSubOrder = (id: number) =>
  api<OrderDetail>(`/orders/sub-orders/${id}/complete`, { method: "PATCH" });

// ---- VNPay ----
export const createVnpayPayment = (id_order: number) =>
  api<{ id_order: number; txn_ref: string; amount: Money; expires_at: string; payment_url: string }>(
    `/orders/${id_order}/payments/vnpay`,
    { method: "POST" },
  );

export type VnpayReturnResult = {
  success: boolean;
  message: string;
  response_code: string | null;
  txn_ref: string | null;
  id_order: number | null;
  order_code: string | null;
  payment_status: PaymentStatus | null;
};

/** Gửi nguyên chuỗi query VNPay trả về cho backend kiểm chữ ký */
export const verifyVnpayReturn = (search: string) =>
  api<VnpayReturnResult>(`/payments/vnpay/return${search.startsWith("?") ? search : `?${search}`}`, {
    anonymous: true,
  });
