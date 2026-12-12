// Nhãn tiếng Việt và màu cho trạng thái đơn, hoàn tiền, thanh toán
import type { PaymentMethod, PaymentStatus, RefundStatus, SubOrderStatus } from "@/lib/api/orders";

export const SUB_ORDER_STATUS: Record<SubOrderStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "warning" },
  PENDING: { label: "Chờ xác nhận", tone: "warning" },
  CONFIRMED: { label: "Đã xác nhận", tone: "info" },
  SHIPPING: { label: "Đang giao", tone: "info" },
  DELIVERED: { label: "Đã giao", tone: "success" },
  COMPLETED: { label: "Hoàn tất", tone: "success" },
  CANCELLED: { label: "Đã hủy", tone: "muted" },
  RETURNED: { label: "Giao thất bại", tone: "danger" },
};

/** Thứ tự các tab trong trang "Đơn mua" */
export const ORDER_TABS: { value?: SubOrderStatus; label: string }[] = [
  { label: "Tất cả" },
  { value: "PENDING_PAYMENT", label: "Chờ thanh toán" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "COMPLETED", label: "Hoàn tất" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "RETURNED", label: "Giao thất bại" },
];

export const REFUND_STATUS: Record<Exclude<RefundStatus, "NONE">, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Chờ duyệt hoàn tiền", tone: "warning" },
  APPROVED: { label: "Đã duyệt hoàn tiền", tone: "info" },
  PROCESSING: { label: "Đang hoàn tiền", tone: "info" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "success" },
  FAILED: { label: "Hoàn tiền lỗi, sàn đang xử lý", tone: "danger" },
  REJECTED: { label: "Từ chối hoàn tiền", tone: "danger" },
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  COD: "Thanh toán khi nhận hàng (COD)",
  VNPAY: "VNPay",
};

export const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  REFUNDED: "Đã hoàn tiền",
};

export const CANCELLED_BY: Record<string, string> = {
  BUYER: "Bạn đã hủy",
  SELLER: "Người bán đã hủy",
  SYSTEM: "Tự hủy do quá hạn thanh toán",
  ADMIN: "Quản trị viên đã hủy",
};

export type Tone = "warning" | "info" | "success" | "danger" | "muted";

export const TONE_CLASS: Record<Tone, string> = {
  warning: "bg-amber-100 text-amber-800",
  info: "bg-sky-100 text-sky-800",
  success: "bg-emerald-100 text-emerald-800",
  danger: "bg-red-100 text-red-700",
  muted: "bg-muted text-muted-foreground",
};
