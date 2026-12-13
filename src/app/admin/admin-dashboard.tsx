"use client";

// Tổng quan Trang quản trị: việc cần xử lý (shop chờ duyệt, hoàn tiền, lệnh rút), shop mới đăng ký
// và lệnh rút đang chờ chuyển khoản. Biểu đồ (Chart.js) lấy từ GET /admin/stats.
import { useState } from "react";
import Link from "next/link";
import { useQueries, useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, Banknote, RotateCcw, Store } from "lucide-react";
import { BarChart, dateLabel, DonutChart, LineChart } from "@/components/charts/charts";
import { ChartCard, ORDER_STATUS_CHART, RangePicker } from "@/components/charts/chart-card";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { listAdminOrders, listAdminShops, listAdminWithdrawals } from "@/lib/api/admin";
import { getAdminStats, type StatsParams } from "@/lib/api/stats";
import { AK } from "@/lib/admin-queries";
import { formatDateTime, formatVnd } from "@/lib/format";
import { SHOP_STATUS } from "./shops/admin-shops";

const TODO = [
  { key: "shops", label: "Shop chờ duyệt", hint: "Hồ sơ đăng ký mở gian hàng", icon: Store, href: "/admin/shops" },
  { key: "refunds", label: "Hoàn tiền chờ duyệt", hint: "Người mua yêu cầu hoàn tiền", icon: RotateCcw, href: "/admin/orders" },
  { key: "failed", label: "Hoàn tiền lỗi", hint: "VNPay trả về lỗi, cần gọi lại", icon: AlertTriangle, href: "/admin/orders" },
  { key: "withdrawals", label: "Lệnh rút chờ xử lý", hint: "Cần chuyển khoản cho người bán", icon: Banknote, href: "/admin/withdrawals" },
] as const;

export function AdminDashboard() {
  const [range, setRange] = useState<Required<StatsParams>>({ days: 30, group: "day" });
  const stats = useQuery({ queryKey: ["admin", "stats", range.days, range.group], queryFn: () => getAdminStats(range) });
  const s = stats.data;
  const counts = useQueries({
    queries: [
      { queryKey: [...AK.shops, "count", "PENDING"], queryFn: () => listAdminShops({ status: "PENDING" }) },
      { queryKey: [...AK.orders, "count", "REQUESTED"], queryFn: () => listAdminOrders({ refund_status: "REQUESTED" }) },
      { queryKey: [...AK.orders, "count", "FAILED"], queryFn: () => listAdminOrders({ refund_status: "FAILED" }) },
      { queryKey: [...AK.withdrawals, "count", "PENDING"], queryFn: () => listAdminWithdrawals({ status: "PENDING" }) },
    ],
  });

  const pendingShops = useQuery({
    queryKey: [...AK.shops, "list", "PENDING", "dashboard"],
    queryFn: () => listAdminShops({ status: "PENDING" }),
  });
  const pendingWithdrawals = useQuery({
    queryKey: [...AK.withdrawals, "list", "PENDING", "dashboard"],
    queryFn: () => listAdminWithdrawals({ status: "PENDING" }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Trang quản trị"
        title="Bảng điều khiển"
        description="Duyệt gian hàng, kiểm duyệt nội dung và xử lý dòng tiền của sàn."
      />

      <section>
        <h2 className="mb-3 text-sm font-semibold tracking-wider text-muted-foreground uppercase">Việc cần xử lý</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TODO.map((t, i) => {
            const total = counts[i].data?.meta.total;
            return (
              <StatCard
                key={t.key}
                label={t.label}
                value={counts[i].isPending ? "…" : (total ?? 0)}
                hint={t.hint}
                icon={t.icon}
                href={t.href}
                accent={!!total && total > 0}
              />
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          className="lg:col-span-2"
          title="Doanh thu và hoa hồng của sàn"
          description={
            s
              ? `Giá trị hàng hoàn tất ${formatVnd(s.totals.gmv)}, hoa hồng sàn thu ${formatVnd(s.totals.commission)} (${s.totals.completed} đơn, ${range.days} ngày gần nhất)`
              : "Tính trên các đơn đã hoàn tất"
          }
          actions={<RangePicker {...range} onChange={setRange} />}
          loading={stats.isPending}
          empty={!s?.totals.completed}
        >
          {s && (
            <LineChart
              money
              labels={s.revenue_series.map((r) => dateLabel(r.date, range.group))}
              series={[
                { label: "Giá trị hàng", data: s.revenue_series.map((r) => r.gmv), color: "#775746" },
                { label: "Hoa hồng sàn", data: s.revenue_series.map((r) => r.commission), color: "#94452c" },
              ]}
            />
          )}
        </ChartCard>
        <ChartCard
          title="Đơn mới"
          description={s ? `${s.totals.orders} đơn đặt trong ${range.days} ngày gần nhất` : undefined}
          loading={stats.isPending}
          empty={!s?.totals.orders}
        >
          {s && (
            <BarChart
              suffix=" đơn"
              labels={s.orders_series.map((r) => dateLabel(r.date, range.group))}
              series={[{ label: "Đơn mới", data: s.orders_series.map((r) => r.orders) }]}
            />
          )}
        </ChartCard>
        <ChartCard
          title="Tỷ lệ đơn theo trạng thái"
          description={`${range.days} ngày gần nhất`}
          loading={stats.isPending}
          empty={!s?.status_breakdown.some((x) => x.count > 0)}
        >
          {s && (
            <DonutChart
              labels={s.status_breakdown.map((x) => ORDER_STATUS_CHART[x.status]?.label ?? x.status)}
              data={s.status_breakdown.map((x) => x.count)}
              colors={s.status_breakdown.map((x) => ORDER_STATUS_CHART[x.status]?.color ?? "#999")}
            />
          )}
        </ChartCard>
        <ChartCard
          className="lg:col-span-2"
          title="Shop mới đăng ký theo tuần"
          description={s ? `${s.totals.new_shops} hồ sơ mới, ${s.totals.pending_shops} đang chờ duyệt, ${s.totals.active_shops} shop đang hoạt động` : undefined}
          loading={stats.isPending}
          empty={!s?.totals.new_shops}
        >
          {s && (
            <BarChart
              suffix=" shop"
              labels={s.shops_series.map((r) => dateLabel(r.date, "week"))}
              series={[{ label: "Shop mới", data: s.shops_series.map((r) => r.shops) }]}
            />
          )}
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-medium">Gian hàng chờ duyệt</h2>
            <Link href="/admin/shops" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              Xem tất cả <ArrowRight className="size-4" />
            </Link>
          </div>
          {pendingShops.isPending ? (
            <div className="h-40 animate-pulse rounded-lg bg-muted" />
          ) : pendingShops.data?.data.length ? (
            <ul className="divide-y divide-border/60">
              {pendingShops.data.data.slice(0, 5).map((s) => (
                <li key={s.id_shop} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{s.shop_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.user.email} · {formatDateTime(s.created_at)}
                    </p>
                  </div>
                  <StatusBadge tone={SHOP_STATUS[s.status].tone}>{SHOP_STATUS[s.status].label}</StatusBadge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">Không có hồ sơ nào đang chờ duyệt.</p>
          )}
        </section>

        <section className="rounded-xl bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-medium">Lệnh rút chờ chuyển khoản</h2>
            <Link href="/admin/withdrawals" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              Xem tất cả <ArrowRight className="size-4" />
            </Link>
          </div>
          {pendingWithdrawals.isPending ? (
            <div className="h-40 animate-pulse rounded-lg bg-muted" />
          ) : pendingWithdrawals.data?.data.length ? (
            <ul className="divide-y divide-border/60">
              {pendingWithdrawals.data.data.slice(0, 5).map((w) => (
                <li key={w.id_withdrawal} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{w.shop.shop_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {w.bank_name} · {w.bank_account_number}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatVnd(w.amount)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">Không có lệnh rút nào đang chờ.</p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" nativeButton={false} render={<Link href="/admin/categories" />}>
          Danh mục sàn
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/admin/vouchers" />}>
          Voucher sàn
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/admin/products" />}>
          Kiểm duyệt sản phẩm
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/admin/reviews" />}>
          Đánh giá
        </Button>
      </div>
    </div>
  );
}
