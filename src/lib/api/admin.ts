// API Trang quản trị (/admin/...). Chỉ tài khoản ADMIN gọi được.
import { api, apiBlob, apiRaw, type Paginated } from "@/lib/api/client";
import type { Money } from "@/lib/api/catalog-types";
import type { OrderItem, PaymentMethod, PaymentStatus, RefundStatus, SubOrderStatus } from "@/lib/api/orders";
import type { PickupInfo, ShippingInfo } from "@/lib/api/shipping";
import type { ProductStatus, SellerVoucher, VoucherInput, WithdrawalStatus } from "@/lib/api/seller";

// ---------------- Shop ----------------
export type ShopStatus = "PENDING" | "ACTIVE" | "REJECTED" | "LOCKED";

type ShopOwner = { id_user: number; fullname: string; email: string; phone_number: string | null };

export type AdminShopRow = {
  id_shop: number;
  shop_name: string;
  slug: string;
  status: ShopStatus;
  province: string | null;
  created_at: string;
  user: ShopOwner;
};

/** Hồ sơ đầy đủ để xét duyệt: mã số thuế, ngân hàng, lý do từ chối / khóa */
export type AdminShop = AdminShopRow & {
  description: string | null;
  address: string;
  phone_number: string;
  tax_code: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  logo_url: string | null;
  cover_url: string | null;
  reject_reason: string | null;
  lock_reason: string | null;
  pending_balance: Money;
  available_balance: Money;
  /** CCCD của chủ shop: chỉ có số đã che; số đầy đủ và ảnh lấy bằng getShopIdentity / getShopIdentityImage */
  identity: { submitted: boolean; cccd_masked: string | null; updated_at: string | null };
};

export const listAdminShops = (query: { status?: ShopStatus; q?: string; page?: number }) =>
  apiRaw<Paginated<AdminShopRow>>("/admin/shops", { query: { ...query, limit: 20 } });
export const getAdminShop = (id: number) => api<AdminShop>(`/admin/shops/${id}`);
export const approveShop = (id: number) => api<AdminShop>(`/admin/shops/${id}/approve`, { method: "PATCH" });
export const rejectShop = (id: number, reason: string) =>
  api<AdminShop>(`/admin/shops/${id}/reject`, { method: "PATCH", body: { reason } });
export const lockShop = (id: number, reason: string) =>
  api<AdminShop>(`/admin/shops/${id}/lock`, { method: "PATCH", body: { reason } });
export const unlockShop = (id: number) => api<AdminShop>(`/admin/shops/${id}/unlock`, { method: "PATCH" });

/** Số CCCD đã giải mã (mỗi lần gọi đều được ghi log trên máy chủ) */
export const getShopIdentity = (id: number) => api<{ cccd_number: string; updated_at: string }>(`/admin/shops/${id}/identity`);
/** Ảnh CCCD đã giải mã (nội dung ảnh) */
export const getShopIdentityImage = (id: number, side: "front" | "back") => apiBlob(`/admin/shops/${id}/identity/${side}`);

// ---------------- Danh mục sàn ----------------
// Cây danh mục đọc từ API công khai GET /categories (xem lib/api/catalog-types)
export const createCategory = (input: { category_name: string; id_categories_parent?: number; commission_rate?: number }) =>
  api<{ id_category: number }>("/admin/categories", { method: "POST", body: input });
export const updateCategory = (id: number, input: { category_name?: string; commission_rate?: number }) =>
  api<{ id_category: number }>(`/admin/categories/${id}`, { method: "PATCH", body: input });
export const deleteCategory = (id: number) => api<void>(`/admin/categories/${id}`, { method: "DELETE" });

// ---------------- Sản phẩm ----------------
export type AdminProductStatus = ProductStatus | "DELETED";

export type AdminProductRow = {
  id_product: number;
  product_name: string;
  images: string[];
  status: AdminProductStatus;
  ban_reason: string | null;
  min_price: Money | null;
  max_price: Money | null;
  created_at: string;
  shop: { id_shop: number; shop_name: string };
};

/** Bộ lọc dùng chung: q = tên sản phẩm, shop_q = tên shop, category (gồm danh mục con), from/to = ngày tạo yyyy-mm-dd */
export type AdminProductFilters = {
  status?: AdminProductStatus;
  q?: string;
  shop_q?: string;
  category?: number;
  from?: string;
  to?: string;
};

export const listAdminProducts = (query: AdminProductFilters & { shop?: number; page?: number; limit?: number }) =>
  apiRaw<Paginated<AdminProductRow>>("/admin/products", { query: { limit: 20, ...query } });

export type ShopProductGroup = {
  id_shop: number;
  shop_name: string;
  slug: string;
  province: string | null;
  status: ShopStatus;
  counts: { total: number; active: number; hidden: number; banned: number; deleted: number };
};

/** Gom sản phẩm theo shop (mỗi dòng một shop, kèm số sản phẩm theo trạng thái) */
export const listAdminProductGroups = (query: AdminProductFilters & { page?: number }) =>
  apiRaw<Paginated<ShopProductGroup>>("/admin/products/by-shop", { query: { limit: 20, ...query } });
export const banProduct = (id: number, reason: string) =>
  api<AdminProductRow>(`/admin/products/${id}/ban`, { method: "PATCH", body: { reason } });
export const unbanProduct = (id: number) => api<AdminProductRow>(`/admin/products/${id}/unban`, { method: "PATCH" });

// ---------------- Đơn hàng và hoàn tiền ----------------
type BuyerLite = { id_user: number; fullname: string; email: string };
type ShopLite = { id_shop: number; shop_name: string; slug: string };

export type AdminSubOrderRow = {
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
  cancel_reason: string | null;
  cancelled_by: "BUYER" | "SELLER" | "SYSTEM" | "ADMIN" | null;
  refund_status: RefundStatus;
  tracking_code: string | null;
  created_at: string;
  shop: ShopLite;
  order: {
    id_order: number;
    order_code: string;
    payment_method: PaymentMethod;
    payment_status: PaymentStatus;
    user: BuyerLite;
  };
};

/** Nhật ký một lần gọi API hoàn tiền sang VNPay */
export type RefundLog = {
  id_refund: number;
  amount: Money;
  status: string;
  provider_message: string | null;
  created_at: string;
};

export type AdminPayment = {
  id_payment: number;
  method: PaymentMethod;
  status: string;
  amount: Money;
  transaction_no: string | null;
  bank_code: string | null;
  paid_at: string | null;
  created_at: string;
};

export type AdminOrder = {
  id_order: number;
  order_code: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  items_total: Money;
  shipping_fee_total: Money;
  discount_total: Money;
  grand_total: Money;
  receiver_name: string;
  receiver_phone: string;
  shipping_address: string;
  note: string | null;
  created_at: string;
  user: BuyerLite;
  platform_voucher: { code: string; name: string } | null;
  payments: AdminPayment[];
  sub_orders: (AdminSubOrderRow & ShippingInfo & PickupInfo & {
    shipped_at: string | null;
    shop_voucher: { code: string; name: string } | null;
    items: (OrderItem & { commission_rate: Money; commission_amount: Money })[];
    refunds: RefundLog[];
  })[];
};

export const listAdminOrders = (query: {
  status?: SubOrderStatus;
  refund_status?: RefundStatus;
  q?: string;
  shop_q?: string;
  payment_method?: "COD" | "VNPAY";
  from?: string;
  to?: string;
  page?: number;
}) => apiRaw<Paginated<AdminSubOrderRow>>("/admin/orders", { query: { ...query, limit: 20 } });
export const getAdminOrder = (id: number) => api<AdminOrder>(`/admin/orders/${id}`);

const refundPath = (idSubOrder: number) => `/admin/orders/sub-orders/${idSubOrder}/refund`;
export const approveRefund = (idSubOrder: number) => api<unknown>(`${refundPath(idSubOrder)}/approve`, { method: "PATCH" });
export const rejectRefund = (idSubOrder: number, reason: string) =>
  api<unknown>(`${refundPath(idSubOrder)}/reject`, { method: "PATCH", body: { reason } });
export const retryRefund = (idSubOrder: number) => api<unknown>(`${refundPath(idSubOrder)}/retry`, { method: "PATCH" });

// ---------------- Voucher sàn ----------------
// Cùng kiểu dữ liệu với voucher shop, chỉ khác tiền tố đường dẫn
export type VoucherListQuery = {
  status?: "upcoming" | "ongoing" | "ended";
  q?: string;
  discount_type?: "FIXED" | "PERCENT";
  start_month?: string; // yyyy-MM
  end_month?: string;
  group?: "discount_type" | "start_month" | "end_month";
  page?: number;
};

export const listAdminVouchers = (query: VoucherListQuery) =>
  apiRaw<Paginated<SellerVoucher>>("/admin/vouchers", { query: { ...query, limit: query.group ? 50 : 20 } });
export const createAdminVoucher = (input: VoucherInput) =>
  api<SellerVoucher>("/admin/vouchers", { method: "POST", body: input });
export const updateAdminVoucher = (id: number, input: Partial<VoucherInput>) =>
  api<SellerVoucher>(`/admin/vouchers/${id}`, { method: "PATCH", body: input });
export const endAdminVoucher = (id: number) => api<SellerVoucher>(`/admin/vouchers/${id}/end`, { method: "PATCH" });
export const deleteAdminVoucher = (id: number) => api<void>(`/admin/vouchers/${id}`, { method: "DELETE" });

// ---------------- Lệnh rút tiền ----------------
export type AdminWithdrawalRow = {
  id_withdrawal: number;
  amount: Money;
  fee: Money;
  status: WithdrawalStatus;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
  transfer_ref: string | null;
  reject_reason: string | null;
  processed_by: number | null;
  processed_at: string | null;
  created_at: string;
  shop: ShopLite;
};

export type AdminWithdrawal = AdminWithdrawalRow & {
  entries: { type: string; bucket: string; amount: Money; balance_after: Money; created_at: string }[];
};

export const listAdminWithdrawals = (query: { status?: WithdrawalStatus; q?: string; from?: string; to?: string; page?: number }) =>
  apiRaw<Paginated<AdminWithdrawalRow>>("/admin/withdrawals", { query: { ...query, limit: 20 } });
export const getAdminWithdrawal = (id: number) => api<AdminWithdrawal>(`/admin/withdrawals/${id}`);
export const markWithdrawalPaid = (id: number, transfer_ref: string) =>
  api<AdminWithdrawal>(`/admin/withdrawals/${id}/paid`, { method: "PATCH", body: { transfer_ref } });
export const rejectWithdrawal = (id: number, reason: string) =>
  api<AdminWithdrawal>(`/admin/withdrawals/${id}/reject`, { method: "PATCH", body: { reason } });

// ---------------- Đánh giá ----------------
export type AdminReview = {
  id_review: number;
  rating: number;
  comment: string | null;
  images: string[];
  size: string;
  color: string;
  status: "VISIBLE" | "HIDDEN";
  hidden_reason: string | null;
  hidden_at: string | null;
  created_at: string;
  product: { id_product: number; product_name: string };
  shop: ShopLite;
  user: BuyerLite;
};

export const listAdminReviews = (query: {
  status?: "VISIBLE" | "HIDDEN";
  rating?: number;
  q?: string;
  shop_q?: string;
  from?: string;
  to?: string;
  page?: number;
}) => apiRaw<Paginated<AdminReview>>("/admin/reviews", { query: { ...query, limit: 20 } });
export const hideReview = (id: number, reason: string) =>
  api<AdminReview>(`/admin/reviews/${id}/hide`, { method: "PATCH", body: { reason } });
export const unhideReview = (id: number) => api<AdminReview>(`/admin/reviews/${id}/unhide`, { method: "PATCH" });
