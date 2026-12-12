"use client";

// Quản lý đơn hàng (theo Stitch "Tất cả đơn hàng"): tab trạng thái kèm số đơn, tìm theo mã, xử lý nhanh từng đơn.
// Đơn chờ thanh toán VNPay không hiện ở đây (người mua chưa trả tiền).
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import { Search, User } from "lucide-react";
import { ItemThumb } from "@/components/order/item-thumb";
import { StatusBadge } from "@/components/order/status-badge";
import { OrderActions } from "@/components/seller/order-actions";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { Button } from "@/components/ui/button";
import { listSellerOrders, type SellerOrderStatus } from "@/lib/api/seller";
import { formatDateTime, formatVnd } from "@/lib/format";
import { PAYMENT_STATUS, REFUND_STATUS, SUB_ORDER_STATUS } from "@/lib/order-status";
import { SK } from "@/lib/seller-queries";
import { cn } from "@/lib/utils";

const TABS: { value?: SellerOrderStatus; label: string }[] = [
  { label: "Tất cả" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "CONFIRMED", label: "Chờ giao" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "COMPLETED", label: "Hoàn tất" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "RETURNED", label: "Giao thất bại" },
];

export function SellerOrders() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = TABS.find((t) => t.value === params.get("status"))?.value;
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [text, setText] = useState(q);

  const go = (next: { status?: string; q?: string; page?: number }) => {
    const merged = { status, q, ...next };
    const p = new URLSearchParams();
    if (merged.status) p.set("status", merged.status);
    if (merged.q) p.set("q", merged.q);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    router.push(`${pathname}${p.size ? `?${p}` : ""}`);
  };

  const counts = useQueries({
    queries: TABS.map((t) => ({
      queryKey: [...SK.orders, "count", t.value ?? "all"],
      queryFn: () => listSellerOrders({ status: t.value, limit: 1 }),
    })),
  });
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...SK.orders, "list", status ?? "all", q, page],
    queryFn: () => listSellerOrders({ status, q: q || undefined, page, limit: 10 }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader eyebrow="Quản lý đơn hàng" title="Đơn hàng" description="Xác nhận đơn, giao cho đơn vị vận chuyển và theo dõi trạng thái." />

      <nav className="mb-4 flex gap-1 overflow-x-auto rounded-xl bg-card p-1 shadow-sm" aria-label="Trạng thái đơn">
        {TABS.map((t, i) => {
          const on = t.value === status;
          const n = counts[i].data?.meta.total;
          return (
            <button
              key={t.label}
              type="button"
              onClick={() => go({ status: t.value, page: 1 })}
              aria-pressed={on}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap",
                on ? "bg-brand-soft font-semibold text-primary" : "hover:bg-muted",
              )}
            >
              {t.label}
              {n !== undefined && (
                <span className={cn("rounded-full px-1.5 text-xs", on ? "bg-primary text-primary-foreground" : "bg-muted")}>{n}</span>
              )}
            </button>
          );
        })}
      </nav>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: text.trim(), page: 1 });
        }}
        className="mb-4 flex items-center gap-2 rounded-lg bg-card px-3 shadow-sm sm:w-80"
      >
        <Search className="size-4 text-muted-foreground" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tìm theo mã đơn"
          aria-label="Tìm theo mã đơn"
          className="h-10 flex-1 bg-transparent text-sm outline-none"
        />
      </form>

      {isPending ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : isError ? (
        <div className="rounded-xl bg-card p-10 text-center shadow-sm">
          <Button onClick={() => refetch()}>Thử lại</Button>
        </div>
      ) : data.data.length === 0 ? (
        <p className="rounded-xl bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">Không có đơn hàng nào.</p>
      ) : (
        <div className="space-y-3">
          {data.data.map((o) => {
            const st = SUB_ORDER_STATUS[o.status];
            const refund = o.refund_status !== "NONE" ? REFUND_STATUS[o.refund_status] : null;
            return (
              <article key={o.id_sub_order} className="rounded-xl bg-card shadow-sm">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/seller/orders/${o.id_sub_order}`} className="font-heading font-medium text-primary hover:underline">
                      #{o.sub_order_code}
                    </Link>
                    <span className="text-xs text-muted-foreground">{formatDateTime(o.created_at)}</span>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <User className="size-3.5" /> {o.order.receiver_name} · {o.order.receiver_phone}
                  </span>
                </header>
                <div className="grid gap-4 p-4 md:grid-cols-[1fr_11rem_11rem_auto] md:items-center">
                  <ul className="space-y-2">
                    {o.items.slice(0, 2).map((i) => (
                      <li key={i.id_sub_order_item} className="flex items-center gap-3">
                        <ItemThumb src={i.image_url} alt={i.product_name} className="size-12" />
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-sm font-medium">{i.product_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {i.color}, {i.size} · {formatVnd(i.unit_price)} x{i.quantity}
                          </p>
                        </div>
                      </li>
                    ))}
                    {o.items.length > 2 && <li className="text-xs text-muted-foreground">và {o.items.length - 2} sản phẩm khác</li>}
                  </ul>
                  <div className="text-sm">
                    <p className="font-semibold">{formatVnd(o.total)}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.order.payment_method === "COD" ? "COD (thu khi giao)" : `VNPay · ${PAYMENT_STATUS[o.order.payment_status]}`}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                    {refund && <StatusBadge tone={refund.tone}>{refund.label}</StatusBadge>}
                    {o.tracking_code && <span className="text-xs text-muted-foreground">Vận đơn {o.tracking_code}</span>}
                  </div>
                  <div className="flex flex-col items-stretch gap-2 md:items-end">
                    <OrderActions order={o} compact />
                    <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={`/seller/orders/${o.id_sub_order}`} />}>
                      Xem chi tiết
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
          <Pager page={page} totalPages={data.meta.total_pages} onPage={(p) => go({ page: p })} />
        </div>
      )}
    </>
  );
}
