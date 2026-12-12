// Định dạng hiển thị dùng chung: tiền, ngày, số lượng.

/** 1250000 hoặc "1250000" → "1.250.000₫" */
export function formatVnd(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "";
  return `${new Intl.NumberFormat("vi-VN").format(Number(value))}₫`;
}

/** Khoảng giá: "100.000₫" hoặc "100.000₫ – 250.000₫" */
export function formatPriceRange(min: number | string | null, max: number | string | null) {
  if (min === null) return "";
  if (max === null || Number(min) === Number(max)) return formatVnd(min);
  return `${formatVnd(min)} – ${formatVnd(max)}`;
}

/** 1520 → "1,5k" (lượt bán, số đánh giá) */
export function formatCount(n: number) {
  if (n < 1000) return String(n);
  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(n / 1000)}k`;
}

export function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** "Tham gia 12/2026" */
export function formatMonthYear(value: string | Date) {
  return new Date(value).toLocaleDateString("vi-VN", { month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
}

/** Điểm đánh giá 1 chữ số thập phân: "4.5" → "4,5" */
export function formatRating(value: number | string) {
  return new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(value));
}

/** "14:05 12/12/2026" */
export function formatDateTime(value: string | Date) {
  return new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
