// API Kênh người bán (/seller/...). Chỉ tài khoản SELLER có shop đang hoạt động gọi được.
import { api, apiRaw, type Paginated } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";
import type { OrderItem, PaymentMethod, PaymentStatus, RefundStatus, SubOrderStatus } from "@/lib/api/orders";
import type { GoodsType, PickupInfo, ShippingInfo } from "@/lib/api/shipping";

// ---------------- Shop ----------------
export type SellerShop = {
  id_shop: number;
  shop_name: string;
  slug: string;
  description: string | null;
  address: string;
  province: string | null;
  phone_number: string;
  status: "ACTIVE" | "PENDING" | "REJECTED" | "LOCKED";
  tax_code: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  bank_updated_at: string | null;
  name_updated_at: string | null;
  logo_url: string | null;
  cover_url: string | null;
  pickup_contact_name: string | null;
  pickup_phone: string | null;
  pickup_address: string | null;
  pickup_province: string | null;
  pickup_note: string | null;
  pending_balance: Money;
  available_balance: Money;
  created_at: string;
};

export const getSellerShop = () => api<SellerShop>("/seller/shop");

/** Sửa hồ sơ shop; có ảnh thì gửi multipart (trường file "logo", "cover") */
export function updateSellerShop(
  fields: Partial<Pick<SellerShop, "shop_name" | "description" | "address" | "province" | "phone_number">>,
  images: { logo?: File | null; cover?: File | null } = {},
) {
  if (!images.logo && !images.cover) return api<SellerShop>("/seller/shop", { method: "PATCH", body: fields });
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => v !== undefined && form.append(k, v ?? ""));
  if (images.logo) form.append("logo", images.logo);
  if (images.cover) form.append("cover", images.cover);
  return api<SellerShop>("/seller/shop", { method: "PATCH", body: form });
}

export type PickupInput = {
  pickup_contact_name: string;
  pickup_phone: string;
  pickup_address: string;
  pickup_province: string;
  pickup_note?: string | null;
};

/** Địa chỉ lấy hàng: nơi đơn vị vận chuyển đến lấy (áp dụng cho các đơn đặt từ lúc lưu) */
export const updatePickup = (input: PickupInput) => api<SellerShop>("/seller/shop/pickup", { method: "PATCH", body: input });

export const sendBankOtp = () =>
  api<{ message: string; expires_in?: number; resend_after?: number }>("/seller/shop/bank/otp", { method: "POST" });

export const updateBank = (input: {
  password: string;
  otp: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
}) => api<SellerShop>("/seller/shop/bank", { method: "PATCH", body: input });

// ---------------- Sản phẩm ----------------
export type ProductStatus = "ACTIVE" | "HIDDEN" | "BANNED";

export type SellerProductRow = {
  id_product: number;
  product_name: string;
  images: string[];
  status: ProductStatus;
  ban_reason: string | null;
  min_price: Money | null;
  max_price: Money | null;
  sold_count: number;
  is_featured: boolean;
  created_at: string;
  _count: { skus: number };
};

export type SellerSku = {
  id_sku: number;
  sku_code: string;
  size: string;
  color: string;
  price: Money;
  stock: number;
  image_url: string | null;
  is_active: boolean;
};

export type SellerProduct = {
  id_product: number;
  id_category: number;
  product_name: string;
  description: string | null;
  attributes: Record<string, string> | null;
  images: string[];
  status: ProductStatus;
  ban_reason: string | null;
  is_featured: boolean;
  featured_order: number | null;
  sold_count: number;
  weight_g: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  goods_type: GoodsType;
  category: { id_category: number; category_name: string };
  skus: SellerSku[];
};

export type SellerProductListQuery = {
  status?: ProductStatus;
  q?: string;
  category?: number; // gồm cả loại mặt hàng con
  stock?: "IN_STOCK" | "LOW" | "OUT";
  featured?: boolean;
  from?: string; // ngày tạo, yyyy-mm-dd (giờ Việt Nam)
  to?: string;
  sort?: "newest" | "oldest" | "best_selling" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
};
export const listSellerProducts = (query: SellerProductListQuery) =>
  apiRaw<Paginated<SellerProductRow>>("/seller/products", { query });

export const getSellerProduct = (id: number) => api<SellerProduct>(`/seller/products/${id}`);

export type NewSku = { sku_code: string; size: string; color: string; price: number; stock: number };

export type ProductShipping = { weight_g: number; length_cm: number; width_cm: number; height_cm: number; goods_type: GoodsType };

export function createProduct(input: ProductShipping & {
  product_name: string;
  id_category: number;
  description?: string;
  attributes?: Record<string, string>;
  skus: NewSku[];
  images: File[];
}) {
  const form = new FormData();
  form.append("product_name", input.product_name);
  form.append("id_category", String(input.id_category));
  if (input.description) form.append("description", input.description);
  if (input.attributes && Object.keys(input.attributes).length) form.append("attributes", JSON.stringify(input.attributes));
  appendShipping(form, input);
  form.append("skus", JSON.stringify(input.skus));
  input.images.forEach((f) => form.append("images", f));
  return api<SellerProduct>("/seller/products", { method: "POST", body: form });
}

function appendShipping(form: FormData, s: Partial<ProductShipping>) {
  (["weight_g", "length_cm", "width_cm", "height_cm", "goods_type"] as const).forEach((k) => {
    if (s[k] !== undefined) form.append(k, String(s[k]));
  });
}

/** Sửa sản phẩm: keep_images = ảnh cũ giữ lại (theo thứ tự), images = ảnh mới thêm vào cuối */
export function updateProduct(
  id: number,
  input: Partial<ProductShipping> & {
    product_name?: string;
    id_category?: number;
    description?: string;
    attributes?: Record<string, string>;
    keep_images?: string[];
    images?: File[];
  },
) {
  const form = new FormData();
  if (input.product_name !== undefined) form.append("product_name", input.product_name);
  if (input.id_category !== undefined) form.append("id_category", String(input.id_category));
  if (input.description !== undefined) form.append("description", input.description);
  if (input.attributes !== undefined) form.append("attributes", JSON.stringify(input.attributes));
  appendShipping(form, input);
  if (input.keep_images !== undefined) form.append("keep_images", JSON.stringify(input.keep_images));
  input.images?.forEach((f) => form.append("images", f));
  return api<SellerProduct>(`/seller/products/${id}`, { method: "PATCH", body: form });
}

export const setProductStatus = (id: number, status: "ACTIVE" | "HIDDEN") =>
  api(`/seller/products/${id}/status`, { method: "PATCH", body: { status } });

export const setProductFeatured = (id: number, is_featured: boolean) =>
  api(`/seller/products/${id}/featured`, { method: "PATCH", body: { is_featured } });

export const deleteProduct = (id: number) => api<void>(`/seller/products/${id}`, { method: "DELETE" });

export function addSku(id: number, sku: NewSku, image?: File | null) {
  const form = new FormData();
  Object.entries(sku).forEach(([k, v]) => form.append(k, String(v)));
  if (image) form.append("image", image);
  return api<SellerSku>(`/seller/products/${id}/skus`, { method: "POST", body: form });
}

export function updateSku(
  id: number,
  skuId: number,
  fields: { sku_code?: string; price?: number; stock?: number; is_active?: boolean; remove_image?: boolean },
  image?: File | null,
) {
  const form = new FormData();
  Object.entries(fields).forEach(([k, v]) => v !== undefined && form.append(k, String(v)));
  if (image) form.append("image", image);
  return api<SellerSku>(`/seller/products/${id}/skus/${skuId}`, { method: "PATCH", body: form });
}

// ---------------- Danh mục shop ----------------
export type ShopCategoryRow = {
  id_shop_category: number;
  name: string;
  sort_order: number;
  is_visible: boolean;
  product_count: number;
};

export type ShopCategoryProduct = {
  id_product: number;
  product_name: string;
  status: ProductStatus;
  min_price: Money | null;
  max_price: Money | null;
  image: string | null;
};

const SC = "/seller/shop-categories";
export const listShopCategories = () => api<ShopCategoryRow[]>(SC);
export const createShopCategory = (name: string) => api<ShopCategoryRow>(SC, { method: "POST", body: { name } });
export const updateShopCategory = (id: number, body: { name?: string; is_visible?: boolean }) =>
  api<ShopCategoryRow>(`${SC}/${id}`, { method: "PATCH", body });
export const deleteShopCategory = (id: number) => api<void>(`${SC}/${id}`, { method: "DELETE" });
export const reorderShopCategories = (ids: number[]) =>
  api<ShopCategoryRow[]>(`${SC}/reorder`, { method: "PATCH", body: { ids } });
export const listShopCategoryProducts = (id: number) => api<ShopCategoryProduct[]>(`${SC}/${id}/products`);
export const addShopCategoryProducts = (id: number, product_ids: number[]) =>
  api<{ added: number }>(`${SC}/${id}/products`, { method: "POST", body: { product_ids } });
export const removeShopCategoryProducts = (id: number, product_ids: number[]) =>
  api<{ removed: number }>(`${SC}/${id}/products`, { method: "DELETE", body: { product_ids } });

// ---------------- Đơn hàng ----------------
export type MoneyStatus = "NOT_YET" | "PENDING" | "AVAILABLE" | "NONE";

export type SellerSubOrder = ShippingInfo & PickupInfo & {
  id_sub_order: number;
  sub_order_code: string;
  status: SubOrderStatus;
  items_total: Money;
  shipping_fee: Money;
  shop_discount: Money;
  platform_discount: Money;
  commission_amount: Money;
  seller_amount: Money;
  total: Money;
  money_status: MoneyStatus;
  shop_voucher: { code: string; name: string } | null;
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
  order: {
    id_order: number;
    order_code: string;
    payment_method: PaymentMethod;
    payment_status: PaymentStatus;
    receiver_name: string;
    receiver_phone: string;
    shipping_address: string;
    note: string | null;
  };
  items: OrderItem[];
};

export type SellerOrderStatus = Exclude<SubOrderStatus, "PENDING_PAYMENT">;

export const listSellerOrders = (query: { status?: SellerOrderStatus; q?: string; page?: number; limit?: number }) =>
  apiRaw<Paginated<SellerSubOrder>>("/seller/orders", { query });
export const getSellerOrder = (id: number) => api<SellerSubOrder>(`/seller/orders/${id}`);
export const confirmSellerOrder = (id: number) => api<SellerSubOrder>(`/seller/orders/${id}/confirm`, { method: "PATCH" });
export const shipSellerOrder = (id: number) => api<SellerSubOrder>(`/seller/orders/${id}/ship`, { method: "PATCH" });
export const cancelSellerOrder = (id: number, reason: string) =>
  api<SellerSubOrder>(`/seller/orders/${id}/cancel`, { method: "PATCH", body: { reason } });

// ---------------- Voucher ----------------
export type VoucherState = "UPCOMING" | "ONGOING" | "ENDED";

export type SellerVoucher = {
  id_voucher: number;
  code: string;
  name: string;
  discount_type: "FIXED" | "PERCENT";
  discount_value: Money;
  max_discount: Money | null;
  min_order_value: Money;
  usage_limit: number;
  used_count: number;
  start_at: string;
  end_at: string;
  state: VoucherState;
};

export type VoucherInput = {
  code: string;
  name: string;
  discount_type: "FIXED" | "PERCENT";
  discount_value: number;
  max_discount?: number | null;
  min_order_value: number;
  usage_limit: number;
  start_at: string; // ISO có múi giờ
  end_at: string;
};

export const listSellerVouchers = (query: {
  status?: "upcoming" | "ongoing" | "ended";
  q?: string;
  discount_type?: "FIXED" | "PERCENT";
  start_month?: string;
  end_month?: string;
  group?: "discount_type" | "start_month" | "end_month";
  page?: number;
}) => apiRaw<Paginated<SellerVoucher>>("/seller/vouchers", { query: { ...query, limit: query.group ? 50 : 20 } });
export const createSellerVoucher = (input: VoucherInput) =>
  api<SellerVoucher>("/seller/vouchers", { method: "POST", body: input });
export const updateSellerVoucher = (id: number, input: Partial<VoucherInput>) =>
  api<SellerVoucher>(`/seller/vouchers/${id}`, { method: "PATCH", body: input });
export const endSellerVoucher = (id: number) => api<SellerVoucher>(`/seller/vouchers/${id}/end`, { method: "PATCH" });
export const deleteSellerVoucher = (id: number) => api<void>(`/seller/vouchers/${id}`, { method: "DELETE" });

// ---------------- Ví ----------------
export type Wallet = {
  pending_balance: Money;
  available_balance: Money;
  withdrawal: {
    min_amount: number;
    daily_limit: number;
    withdrawn_today: number;
    remaining_today: number;
    next_fee: number;
    locked_until: string | null;
    pending_count: number;
  };
  bank: { bank_name: string; bank_account_number: string; bank_account_name: string } | null;
};

export type LedgerType =
  | "ORDER_DELIVERED"
  | "ORDER_COMPLETED"
  | "WITHDRAWAL"
  | "WITHDRAWAL_FEE"
  | "WITHDRAWAL_REVERSAL"
  | "FEE_REVERSAL";

export type LedgerEntry = {
  id_ledger_entry: number;
  type: LedgerType;
  bucket: "PENDING" | "AVAILABLE";
  amount: Money;
  balance_after: Money;
  created_at: string;
  sub_order: { id_sub_order: number; sub_order_code: string } | null;
  id_withdrawal: number | null;
};

export type WithdrawalStatus = "PENDING" | "PAID" | "REJECTED" | "CANCELLED";

export type Withdrawal = {
  id_withdrawal: number;
  amount: Money;
  fee: Money;
  status: WithdrawalStatus;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
  transfer_ref: string | null;
  reject_reason: string | null;
  processed_at: string | null;
  created_at: string;
};

export const getWallet = () => api<Wallet>("/seller/wallet");
export const listLedger = (query: { bucket?: "PENDING" | "AVAILABLE"; type?: LedgerType; from?: string; to?: string; page?: number }) =>
  apiRaw<Paginated<LedgerEntry>>("/seller/wallet/transactions", { query: { ...query, limit: 15 } });
/** from / to: yyyy-mm-dd, theo giờ Việt Nam */
export const listWithdrawals = (query: { status?: WithdrawalStatus; from?: string; to?: string; page?: number }) =>
  apiRaw<Paginated<Withdrawal>>("/seller/withdrawals", { query: { ...query, limit: 10 } });
/** Bấm "Rút tiền" hai lần (mạng chậm) chỉ tạo một lệnh: gửi cùng Idempotency-Key */
export const createWithdrawal = (amount: number, idempotencyKey: string) =>
  api<Withdrawal>("/seller/withdrawals", {
    method: "POST",
    body: { amount },
    headers: { "Idempotency-Key": idempotencyKey },
  });
export const cancelWithdrawal = (id: number) => api<Withdrawal>(`/seller/withdrawals/${id}/cancel`, { method: "PATCH" });
