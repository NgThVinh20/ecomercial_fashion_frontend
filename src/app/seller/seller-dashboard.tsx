"use client";

// Tổng quan shop (theo Stitch "Tổng quan Kênh người bán"): việc cần xử lý, số dư, sản phẩm bán chạy, đơn chờ xác nhận.
// Biểu đồ (Chart.js): doanh thu theo ngày/tuần, đơn theo trạng thái, sản phẩm bán chạy, lấy từ GET /seller/stats.
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Ban, Clock, ExternalLink, EyeOff, PackageCheck, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { BarChart, dateLabel, DonutChart, HBarChart } from "@/components/charts/charts";
import { ChartCard, ORDER_STATUS_CHART, RangePicker } from "@/components/charts/chart-card";
import { ItemThumb } from "@/components/order/item-thumb";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import {
  confirmSellerOrder,
  getSellerShop,
  getWallet,
  listSellerOrders,
  listSellerProducts,
  type SellerOrderStatus,
} from "@/lib/api/seller";
import { getSellerStats, type StatsParams } from "@/lib/api/stats";
import { formatCount, formatDateTime, formatVnd } from "@/lib/format";
import { SK } from "@/lib/seller-queries";

const TODO: { status: SellerOrderStatus; label: string; hint: string; icon: typeof Clock }[] = [
  { status: "PENDING", label: "Chờ xác nhận", hint: "Cần xác nhận đơn", icon: Clock },
  { status: "CONFIRMED", label: "Chờ giao", hint: "Đóng gói, giao cho vận chuyển", icon: PackageCheck },
  { status: "SHIPPING", label: "Đang giao", hint: "Đơn vị vận chuyển đang giao", icon: Truck },
  { status: "DELIVERED", label: "Đã giao", hint: "Chờ người mua xác nhận", icon: PackageCheck },
];

export function SellerDashboard() {
  const qc = useQueryClient();
  const [range, setRange] = useState<Required<StatsParams>>({ days: 30, group: "day" });
  const stats = useQuery({ queryKey: ["seller", "stats", range.days, range.group], queryFn: () => getSellerStats(range) });
  const shop = useQuery({ queryKey: SK.shop, queryFn: getSellerShop });
  const wallet = useQuery({ queryKey: SK.wallet, queryFn: getWallet });
  const counts = useQueries({
    queries: TODO.map((t) => ({
      queryKey: [...SK.orders, "count", t.status],
      queryFn: () => listSellerOrders({ status: t.status, limit: 1 }),
    })),
  });
  const productCounts = useQueries({
    queries: (["HIDDEN", "BANNED"] as const).map((s) => ({
      queryKey: [...SK.products, "count", s],
      queryFn: () => listSellerProducts({ status: s, limit: 1 }),
    })),
  });
  // Bán chạy: lấy tối đa 100 sản phẩm đang bán rồi xếp theo lượt bán
  const top = useQuery({
    queryKey: [...SK.products, "top"],
    queryFn: async () => {
      const res = await listSellerProducts({ status: "ACTIVE", limit: 100 });
      return [...res.data].sort((a, b) => b.sold_count - a.sold_count).slice(0, 5);
    },
  });
  const pending = useQuery({
    queryKey: [...SK.orders, "list", "PENDING", "dashboard"],
    queryFn: () => listSellerOrders({ status: "PENDING", limit: 5 }),
  });
  const confirm = useMutation({
    mutationFn: confirmSellerOrder,
    onSuccess: (o) => {
      toast.success(`Đã xác nhận đơn ${o.sub_order_code}`);
      qc.invalidateQueries({ queryKey: SK.orders });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tổng quan"
        title={shop.data ? `Xin chào, ${shop.data.shop_name}` : "Bảng điều khiển"}
        description="Việc cần làm hôm nay, số dư và sản phẩm bán chạy của shop."
        actions={
          shop.data && (
            <Button variant="outline" nativeButton={false} render={<Link href={`/shops/${shop.data.slug}`} target="_blank" />}>
              <ExternalLink className="size-4" /> Xem shop trên web
            </Button>
          )
        }
      />

      <section className="rounded-xl bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-medium">Việc cần xử lý</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {TODO.map((t, i) => (
            <StatCard
              key={t.status}
              label={t.label}
              value={counts[i].data?.meta.total ?? "–"}
              hint={t.hint}
              icon={t.icon}
              href={`/seller/orders?status=${t.status}`}
              accent={t.status === "PENDING" && (counts[i].data?.meta.total ?? 0) > 0}
            />
          ))}
          <StatCard
            label="Sản phẩm đang ẩn"
            value={productCounts[0].data?.meta.total ?? "–"}
            hint="Không hiện trên sàn"
            icon={EyeOff}
            href="/seller/products?status=HIDDEN"
          />
          <StatCard
            label="Sản phẩm bị cấm"
            value={productCounts[1].data?.meta.total ?? "–"}
            hint="Sửa theo lý do của sàn"
            icon={Ban}
            href="/seller/products?status=BANNED"
            accent={(productCounts[1].data?.meta.total ?? 0) > 0}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Doanh thu"
          description={
            stats.data
              ? `Tiền thực nhận từ đơn hoàn tất: ${formatVnd(stats.data.totals.revenue)} từ ${stats.data.totals.orders_completed} đơn trong ${range.days} ngày gần nhất`
              : "Tiền thực nhận từ đơn hoàn tất"
          }
          actions={<RangePicker {...range} onChange={setRange} />}
          loading={stats.isPending}
          empty={!stats.data?.totals.orders_completed}
        >
          {stats.data && (
            <BarChart
              money
              labels={stats.data.revenue_series.map((r) => dateLabel(r.date, range.group))}
              series={[{ label: "Doanh thu", data: stats.data.revenue_series.map((r) => r.revenue) }]}
            />
          )}
        </ChartCard>
        <ChartCard
          title="Đơn theo trạng thái"
          description={`${range.days} ngày gần nhất`}
          loading={stats.isPending}
          empty={!stats.data?.totals.orders_total}
        >
          {stats.data && (
            <DonutChart
              labels={stats.data.status_breakdown.map((s) => ORDER_STATUS_CHART[s.status]?.label ?? s.status)}
              data={stats.data.status_breakdown.map((s) => s.count)}
              colors={stats.data.status_breakdown.map((s) => ORDER_STATUS_CHART[s.status]?.color ?? "#999")}
            />
          )}
        </ChartCard>
        <ChartCard
          className="lg:col-span-3"
          title="Sản phẩm bán chạy"
          description={`Theo số lượng bán (không tính đơn hủy, hoàn trả), ${range.days} ngày gần nhất`}
          loading={stats.isPending}
          empty={!stats.data?.top_products.length}
        >
          {stats.data && (
            <HBarChart
              label="Đã bán"
              labels={stats.data.top_products.map((p) => p.product_name)}
              data={stats.data.top_products.map((p) => p.quantity)}
            />
          )}
        </ChartCard>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StatCard
          label="Số dư khả dụng"
          value={wallet.data ? formatVnd(wallet.data.available_balance) : "–"}
          hint="Rút được về tài khoản ngân hàng"
          icon={Wallet}
          href="/seller/wallet"
          accent
        />
        <StatCard
          label="Tiền tạm giữ"
          value={wallet.data ? formatVnd(wallet.data.pending_balance) : "–"}
          hint="Đơn đã giao, chuyển sang khả dụng khi đơn hoàn tất"
          icon={Clock}
          href="/seller/wallet"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">Sản phẩm bán chạy</h2>
            <Link href="/seller/products" className="flex items-center gap-1 text-sm text-primary hover:underline">
              Tất cả sản phẩm <ArrowRight className="size-4" />
            </Link>
          </div>
          {top.isPending ? (
            <div className="h-48 animate-pulse rounded-lg bg-muted" />
          ) : !top.data?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Chưa có sản phẩm đang bán.</p>
          ) : (
            <ol className="divide-y divide-border/60">
              {top.data.map((p, i) => (
                <li key={p.id_product} className="flex items-center gap-3 py-3">
                  <span className="w-5 text-center font-heading text-lg text-muted-foreground">{i + 1}</span>
                  <ItemThumb src={p.images[0] ?? null} alt={p.product_name} className="size-12" />
                  <Link href={`/seller/products/${p.id_product}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary">
                    {p.product_name}
                  </Link>
                  <span className="text-right text-xs text-muted-foreground">
                    <b className="block text-sm text-foreground">{formatCount(p.sold_count)}</b>đã bán
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-xl bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-medium">Đơn chờ xác nhận</h2>
            <Link href="/seller/orders?status=PENDING" className="flex items-center gap-1 text-sm text-primary hover:underline">
              Xem tất cả <ArrowRight className="size-4" />
            </Link>
          </div>
          {pending.isPending ? (
            <div className="h-48 animate-pulse rounded-lg bg-muted" />
          ) : !pending.data?.data.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Không có đơn nào đang chờ xác nhận.</p>
          ) : (
            <ul className="space-y-2">
              {pending.data.data.map((o) => (
                <li key={o.id_sub_order} className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-low p-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/seller/orders/${o.id_sub_order}`} className="text-sm font-semibold text-primary hover:underline">
                      {o.sub_order_code}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {o.order.receiver_name} · {o.items.length} sản phẩm · {formatDateTime(o.created_at)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{formatVnd(o.total)}</span>
                  <Button size="sm" onClick={() => confirm.mutate(o.id_sub_order)} disabled={confirm.isPending}>
                    Xác nhận
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
