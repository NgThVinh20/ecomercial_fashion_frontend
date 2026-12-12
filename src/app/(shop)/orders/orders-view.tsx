"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, PackageOpen, Store } from "lucide-react";
import { ItemThumb } from "@/components/order/item-thumb";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { listMyOrders, type SubOrderStatus } from "@/lib/api/orders";
import { formatDate, formatVnd } from "@/lib/format";
import { ORDER_TABS, REFUND_STATUS, SUB_ORDER_STATUS } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const LIMIT = 10;

export function OrdersView() {
  const params = useSearchParams();
  const status = ORDER_TABS.find((t) => t.value === params.get("status"))?.value;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["orders", "list", status ?? "all", page],
    queryFn: () => listMyOrders({ status, page, limit: LIMIT }),
    placeholderData: keepPreviousData,
  });
  const href = (s: SubOrderStatus | undefined, p = 1) => {
    const q = new URLSearchParams();
    if (s) q.set("status", s);
    if (p > 1) q.set("page", String(p));
    const qs = q.toString();
    return `/orders${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">Đơn mua</h1>
        <Link href="/reviews" className="text-sm font-medium text-primary hover:underline">
          Đánh giá sản phẩm đã mua
        </Link>
      </div>

      <nav className="-mx-4 mb-5 flex gap-1 overflow-x-auto border-b border-border/70 px-4" aria-label="Trạng thái đơn">
        {ORDER_TABS.map((t) => (
          <Link
            key={t.label}
            href={href(t.value)}
            aria-current={t.value === status ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap",
              t.value === status ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {isPending ? (
        <div className="space-y-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl bg-card p-10 text-center shadow-sm">
          <p className="mb-3 text-muted-foreground">Không tải được đơn hàng.</p>
          <Button onClick={() => refetch()}>Thử lại</Button>
        </div>
      ) : data.data.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-card p-12 text-center shadow-sm">
          <PackageOpen className="size-10 text-primary/50" />
          <p className="text-muted-foreground">Chưa có đơn hàng nào{status ? " ở trạng thái này" : ""}.</p>
          <Button nativeButton={false} render={<Link href="/products" />}>
            Tiếp tục mua sắm
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {data.data.map((s) => {
            const st = SUB_ORDER_STATUS[s.status];
            const refund = s.refund_status !== "NONE" ? REFUND_STATUS[s.refund_status] : null;
            const shown = s.items.slice(0, 2);
            return (
              <Link
                key={s.id_sub_order}
                href={`/orders/${s.order.id_order}`}
                className="block overflow-hidden rounded-xl bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Store className="size-4 text-primary" /> {s.shop.shop_name}
                  </span>
                  <span className="flex items-center gap-2">
                    {refund && <StatusBadge tone={refund.tone}>{refund.label}</StatusBadge>}
                    <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
                  </span>
                </div>
                <ul className="divide-y divide-border/60">
                  {shown.map((i) => (
                    <li key={i.id_sub_order_item} className="flex gap-3 px-4 py-3">
                      <ItemThumb src={i.image_url} alt={i.product_name} className="size-16" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium">{i.product_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {i.color}, {i.size} · x{i.quantity}
                        </p>
                      </div>
                      <p className="text-sm">{formatVnd(i.line_total)}</p>
                    </li>
                  ))}
                  {s.items.length > shown.length && (
                    <li className="px-4 py-2 text-xs text-muted-foreground">và {s.items.length - shown.length} sản phẩm khác</li>
                  )}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-low/60 px-4 py-3 text-sm">
                  <span className="text-xs text-muted-foreground">
                    Mã {s.sub_order_code} · {formatDate(s.created_at)}
                  </span>
                  <span>
                    Thành tiền: <b className="text-primary">{formatVnd(s.total)}</b>
                  </span>
                </div>
              </Link>
            );
          })}

          {data.meta.total_pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 text-sm">
              <PageLink href={page > 1 ? href(status, page - 1) : null} label="Trang trước">
                <ChevronLeft className="size-4" />
              </PageLink>
              <span>
                Trang {page}/{data.meta.total_pages}
              </span>
              <PageLink href={page < data.meta.total_pages ? href(status, page + 1) : null} label="Trang sau">
                <ChevronRight className="size-4" />
              </PageLink>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PageLink({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  const cls = "flex size-9 items-center justify-center rounded-lg";
  return href ? (
    <Link href={href} aria-label={label} className={cn(cls, "hover:bg-muted")}>
      {children}
    </Link>
  ) : (
    <span aria-hidden className={cn(cls, "opacity-40")}>
      {children}
    </span>
  );
}
