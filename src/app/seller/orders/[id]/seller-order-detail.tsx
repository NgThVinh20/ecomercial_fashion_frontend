"use client";

// Chi tiết đơn của shop (theo Stitch "Chi tiết đơn hàng"): người nhận, sản phẩm, mốc thời gian, tiền shop thực nhận.
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Truck } from "lucide-react";
import { ItemThumb } from "@/components/order/item-thumb";
import { ShippingInfoBlock } from "@/components/order/shipping-info";
import { StatusBadge } from "@/components/order/status-badge";
import { OrderActions } from "@/components/seller/order-actions";
import { Button } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api/client";
import { getSellerOrder, type MoneyStatus, type SellerSubOrder } from "@/lib/api/seller";
import { formatDateTime, formatVnd } from "@/lib/format";
import { CANCELLED_BY, PAYMENT_METHOD, PAYMENT_STATUS, REFUND_STATUS, SUB_ORDER_STATUS } from "@/lib/order-status";
import { SK } from "@/lib/seller-queries";
import { cn } from "@/lib/utils";

const MONEY: Record<MoneyStatus, string> = {
  NOT_YET: "Chưa giao thành công, chưa ghi nhận tiền",
  PENDING: "Đang tạm giữ, vào số dư khả dụng khi đơn hoàn tất",
  AVAILABLE: "Đã vào số dư khả dụng",
  NONE: "Đơn hủy hoặc giao thất bại, không có tiền",
};

const TIMELINE: { key: keyof SellerSubOrder; label: string }[] = [
  { key: "created_at", label: "Đặt hàng" },
  { key: "confirmed_at", label: "Xác nhận" },
  { key: "shipped_at", label: "Giao vận chuyển" },
  { key: "delivered_at", label: "Đã giao" },
  { key: "completed_at", label: "Hoàn tất" },
];

export function SellerOrderDetail({ id }: { id: number }) {
  const q = useQuery({ queryKey: SK.order(id), queryFn: () => getSellerOrder(id), enabled: Number.isInteger(id) && id > 0 });

  if (!Number.isInteger(id) || id <= 0 || (q.error instanceof ApiError && q.error.status === 404)) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted-foreground">Không tìm thấy đơn hàng.</p>
        <Button nativeButton={false} render={<Link href="/seller/orders" />}>
          Về danh sách đơn
        </Button>
      </div>
    );
  }
  if (q.isPending) return <div className="h-96 animate-pulse rounded-xl bg-muted" />;
  if (q.isError) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted-foreground">{errorMessage(q.error)}</p>
        <Button onClick={() => q.refetch()}>Thử lại</Button>
      </div>
    );
  }
  const o = q.data;
  const st = SUB_ORDER_STATUS[o.status];
  const refund = o.refund_status !== "NONE" ? REFUND_STATUS[o.refund_status] : null;

  return (
    <div className="space-y-5">
      <Link href="/seller/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Đơn hàng
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">Chi tiết đơn hàng</p>
          <h1 className="text-2xl font-medium tracking-tight">#{o.sub_order_code}</h1>
          <p className="text-sm text-muted-foreground">
            Đơn tổng {o.order.order_code} · đặt lúc {formatDateTime(o.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
          {refund && <StatusBadge tone={refund.tone}>{refund.label}</StatusBadge>}
        </div>
      </div>

      <section className="rounded-xl bg-card p-5 shadow-sm">
        {o.status !== "CANCELLED" && (
          <ol className="mb-4 grid grid-cols-5 gap-1 text-center text-[11px]">
            {TIMELINE.map((t) => {
              const at = o[t.key] as string | null;
              return (
                <li key={t.key} className="space-y-1">
                  <span className={cn("mx-auto block h-1.5 rounded-full", at ? "bg-primary" : "bg-muted")} />
                  <p className={cn("font-medium", !at && "text-muted-foreground")}>{t.label}</p>
                  {at && <p className="text-muted-foreground">{formatDateTime(at)}</p>}
                </li>
              );
            })}
          </ol>
        )}
        {o.status === "CANCELLED" && (
          <p className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            {o.cancelled_by ? CANCELLED_BY[o.cancelled_by].replace("Bạn đã hủy", "Người mua đã hủy") : "Đơn đã hủy"}
            {o.cancelled_at && ` lúc ${formatDateTime(o.cancelled_at)}`}
            {o.cancel_reason && `. Lý do: ${o.cancel_reason}`}
          </p>
        )}
        {o.status === "RETURNED" && (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            Giao thất bại, hàng hoàn về shop{o.return_reason && `: ${o.return_reason}`}
          </p>
        )}
        <OrderActions order={o} />
        {o.status === "CONFIRMED" && (
          <p className="mt-2 text-xs text-muted-foreground">
            Đóng gói xong thì bấm “Giao cho vận chuyển” để tạo mã vận đơn. Trạng thái “Đã giao” do đơn vị vận chuyển báo về.
          </p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <section className="overflow-hidden rounded-xl bg-card shadow-sm">
          <h2 className="border-b border-border/60 px-5 py-3 font-medium">Sản phẩm ({o.items.length})</h2>
          <ul className="divide-y divide-border/60">
            {o.items.map((i) => (
              <li key={i.id_sub_order_item} className="flex gap-3 px-5 py-3">
                <ItemThumb src={i.image_url} alt={i.product_name} className="size-16" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium">{i.product_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {i.color}, {i.size} · SKU {i.sku_code}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatVnd(i.unit_price)} x{i.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold">{formatVnd(i.line_total)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-5">
          <section className="space-y-2 rounded-xl bg-card p-5 text-sm shadow-sm">
            <h2 className="flex items-center gap-2 font-medium">
              <MapPin className="size-4 text-primary" /> Người nhận
            </h2>
            <p>
              {o.order.receiver_name} · {o.order.receiver_phone}
            </p>
            <p className="text-muted-foreground">{o.order.shipping_address}</p>
            {o.order.note && <p className="rounded-lg bg-surface-low p-2 text-xs">Ghi chú: {o.order.note}</p>}
            {o.shipping_method_name ? (
              <div className="pt-2">
                <ShippingInfoBlock info={o} pickup={o} tracking={o.tracking_code} status={o.status} shippedAt={o.shipped_at} />
              </div>
            ) : (
              o.tracking_code && (
                <p className="flex items-center gap-2 pt-1">
                  <Truck className="size-4 text-primary" /> Mã vận đơn: <b>{o.tracking_code}</b>
                </p>
              )
            )}
          </section>

          <section className="space-y-2 rounded-xl bg-card p-5 text-sm shadow-sm">
            <h2 className="font-medium">Thanh toán</h2>
            <p className="text-muted-foreground">
              {PAYMENT_METHOD[o.order.payment_method]} · {PAYMENT_STATUS[o.order.payment_status]}
            </p>
            <dl className="space-y-1.5 border-t border-border/60 pt-2">
              <Row label="Tiền hàng" value={formatVnd(o.items_total)} />
              <Row label="Phí vận chuyển" value={formatVnd(o.shipping_fee)} />
              {Number(o.shop_discount) > 0 && (
                <Row label={`Voucher shop${o.shop_voucher ? ` ${o.shop_voucher.code}` : ""}`} value={`-${formatVnd(o.shop_discount)}`} />
              )}
              {Number(o.platform_discount) > 0 && <Row label="Voucher sàn (sàn chịu)" value={`-${formatVnd(o.platform_discount)}`} />}
              <Row label="Người mua trả" value={formatVnd(o.total)} strong />
              <Row label="Hoa hồng sàn" value={`-${formatVnd(o.commission_amount)}`} />
              <Row label="Shop thực nhận" value={formatVnd(o.seller_amount)} strong accent />
            </dl>
            <p className="text-xs text-muted-foreground">{MONEY[o.money_status]}</p>
          </section>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn(strong && "font-semibold", accent && "text-primary")}>{value}</dd>
    </div>
  );
}
