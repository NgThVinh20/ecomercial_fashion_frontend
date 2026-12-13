// API thống kê cho biểu đồ: /seller/stats (người bán) và /admin/stats (quản trị)
import { api } from "@/lib/api/client";

export type StatsGroup = "day" | "week";
export type StatsParams = { days?: 7 | 14 | 30 | 60 | 90; group?: StatsGroup };

export type StatusCount = { status: string; count: number };

type Range = { from: string; to: string; days: number; group: StatsGroup };

export type SellerStats = {
  range: Range;
  totals: { revenue: number; gross: number; orders_completed: number; orders_total: number };
  /** date là ngày (hoặc thứ Hai đầu tuần), dạng yyyy-mm-dd */
  revenue_series: { date: string; revenue: number; gross: number; orders: number }[];
  status_breakdown: StatusCount[];
  top_products: { id_product: number; product_name: string; image_url: string | null; quantity: number; revenue: number }[];
};

export type AdminStats = {
  range: Range;
  totals: { gmv: number; commission: number; completed: number; orders: number; new_shops: number; pending_shops: number; active_shops: number };
  revenue_series: { date: string; gmv: number; commission: number; completed: number }[];
  orders_series: { date: string; orders: number }[];
  shops_series: { date: string; shops: number }[];
  status_breakdown: StatusCount[];
};

const qs = (p: StatsParams) => `?days=${p.days ?? 30}&group=${p.group ?? "day"}`;

export const getSellerStats = (p: StatsParams = {}) => api<SellerStats>(`/seller/stats${qs(p)}`);
export const getAdminStats = (p: StatsParams = {}) => api<AdminStats>(`/admin/stats${qs(p)}`);
