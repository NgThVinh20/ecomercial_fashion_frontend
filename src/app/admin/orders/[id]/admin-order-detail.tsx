"use client";

// Chi tiết đơn tổng cho admin: người mua, thanh toán, từng đơn con của shop (tiền hàng, hoa hồng,
// người bán thực nhận) và xử lý hoàn tiền: duyệt, từ chối, gọi lại VNPay khi lỗi.
import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { ItemThumb } from "@/components/order/item-thumb";
import { ShippingInfoBlock } from "@/components/order/shipping-info";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { approveRefund, getAdminOrder, rejectRefund, retryRefund, type AdminOrder } from "@/lib/api/admin";
import { ApiError, errorMessage } from "@/lib/api/client";
import { AK } from "@/lib/admin-queries";
import { formatDateTime, formatVnd } from "@/lib/format";
import { PAYMENT_METHOD, PAYMENT_STATUS, REFUND_STATUS, SUB_ORDER_STATUS } from "@/lib/order-status";

type SubOrder = AdminOrder["sub_orders"][number];

// Nhãn người hủy viết theo góc nhìn quản trị (trang "Đơn mua" của người mua dùng bộ nhãn riêng)
const CANCELLED_BY: Record<string, string> = {
  BUYER: "Người mua đã hủy",
  SELLER: "Người bán đã hủy",
  SYSTEM: "Tự hủy do quá hạn thanh toán",
  ADMIN: "Quản trị viên đã hủy",
};
type RefundAction = { sub: SubOrder; kind: "approve" | "reject" | "retry" };

const REFUND_TEXT = {
  approve: {
    title: "Duyệt hoàn tiền",
    confirm: "Duyệt và hoàn tiền",
    description: "Hệ thống gọi VNPay hoàn tiền cho người mua. Nếu VNPay lỗi, đơn chuyển sang trạng thái hoàn tiền lỗi để thử lại.",
  },
  reject: { title: "Từ chối hoàn tiền", confirm: "Từ chối", description: "Người mua nhận được lý do từ chối. Tiền không được hoàn." },
  retry: { title: "Gọi lại VNPay", confirm: "Thử lại", description: "Gửi lại yêu cầu hoàn tiền cho lần gọi bị lỗi trước đó." },
} as const;

function Money({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-1 text-sm ${muted ? "text-muted-foreground" : ""}`}>
      <span>{label}</span>
      <span className={strong ? "font-semibold tabular-nums" : "tabular-nums"}>{value}</span>
    </div>
  );
}

export function AdminOrderDetail({ id }: { id: number }) {
  const qc = useQueryClient();
  const [action, setAction] = useState<RefundAction | null>(null);
  const q = useQuery({ queryKey: AK.order(id), queryFn: () => getAdminOrder(id), enabled: Number.isInteger(id) && id > 0 });

  if (!Number.isInteger(id) || id <= 0 || (q.error instanceof ApiError && q.error.status === 404)) {
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted-foreground">Không tìm thấy đơn hàng.</p>
        <Button nativeButton={false} render={<Link href="/admin/orders" />}>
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
  const run = async (reason: string) => {
    const { sub, kind } = action!;
    try {
      if (kind === "approve") await approveRefund(sub.id_sub_order);
      else if (kind === "reject") await rejectRefund(sub.id_sub_order, reason);
      else await retryRefund(sub.id_sub_order);
      toast.success("Đã xử lý yêu cầu hoàn tiền");
      qc.invalidateQueries({ queryKey: AK.order(id) });
      qc.invalidateQueries({ queryKey: AK.orders });
    } catch (err) {
      toast.error(errorMessage(err));
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Danh sách đơn
      </Link>

      <section className="rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-mono text-xl font-semibold">{o.order_code}</h1>
            <p className="text-sm text-muted-foreground">Đặt lúc {formatDateTime(o.created_at)}</p>
          </div>
          <div className="text-right text-sm">
            <p>{PAYMENT_METHOD[o.payment_method]}</p>
            <p className="text-muted-foreground">{PAYMENT_STATUS[o.payment_status]}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <h2 className="mb-1 text-sm font-semibold">Người mua</h2>
            <p className="text-sm">
              {o.user.fullname} · {o.user.email}
            </p>
            <p className="text-sm text-muted-foreground">
              Nhận hàng: {o.receiver_name}, {o.receiver_phone}
            </p>
            <p className="text-sm text-muted-foreground">{o.shipping_address}</p>
            {o.note && <p className="mt-1 text-sm text-muted-foreground">Ghi chú: {o.note}</p>}
          </div>
          <div>
            <h2 className="mb-1 text-sm font-semibold">Tổng đơn</h2>
            <Money label="Tiền hàng" value={formatVnd(o.items_total)} />
            <Money label="Phí vận chuyển" value={formatVnd(o.shipping_fee_total)} />
            <Money label={`Giảm giá${o.platform_voucher ? ` (sàn: ${o.platform_voucher.code})` : ""}`} value={`-${formatVnd(o.discount_total)}`} />
            <Money label="Khách thanh toán" value={formatVnd(o.grand_total)} strong />
          </div>
        </div>

        {o.payments.length > 0 && (
          <div className="mt-4 border-t border-border/60 pt-3">
            <h2 className="mb-1 text-sm font-semibold">Giao dịch thanh toán</h2>
            {o.payments.map((p) => (
              <p key={p.id_payment} className="text-xs text-muted-foreground">
                {p.method} · {p.status} · {formatVnd(p.amount)}
                {p.transaction_no ? ` · mã GD ${p.transaction_no}` : ""}
                {p.paid_at ? ` · ${formatDateTime(p.paid_at)}` : ""}
              </p>
            ))}
          </div>
        )}
      </section>

      {o.sub_orders.map((s) => {
        const refund = s.refund_status !== "NONE" ? REFUND_STATUS[s.refund_status] : null;
        return (
          <section key={s.id_sub_order} className="rounded-xl bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono font-semibold">{s.sub_order_code}</p>
                <p className="text-sm text-muted-foreground">{s.shop.shop_name}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge tone={SUB_ORDER_STATUS[s.status].tone}>{SUB_ORDER_STATUS[s.status].label}</StatusBadge>
                {refund && <StatusBadge tone={refund.tone}>{refund.label}</StatusBadge>}
              </div>
            </div>

            {s.cancel_reason && (
              <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
                {s.cancelled_by ? `${CANCELLED_BY[s.cancelled_by] ?? "Đã hủy"}. ` : ""}
                Lý do: {s.cancel_reason}
              </p>
            )}

            <ul className="mt-3 divide-y divide-border/60">
              {s.items.map((it) => (
                <li key={it.id_sub_order_item} className="flex gap-3 py-3">
                  <ItemThumb src={it.image_url} alt={it.product_name} className="size-14" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{it.product_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {it.color}, {it.size} · x{it.quantity} · hoa hồng {Number(it.commission_rate)}%
                    </p>
                  </div>
                  <p className="text-sm tabular-nums">{formatVnd(it.line_total)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-2 grid gap-x-8 border-t border-border/60 pt-3 sm:grid-cols-2">
              <div>
                <Money label="Tiền hàng" value={formatVnd(s.items_total)} />
                <Money label="Phí vận chuyển" value={formatVnd(s.shipping_fee)} />
                <Money label={`Voucher shop${s.shop_voucher ? ` (${s.shop_voucher.code})` : ""}`} value={`-${formatVnd(s.shop_discount)}`} muted />
                <Money label="Voucher sàn chia về đơn này" value={`-${formatVnd(s.platform_discount)}`} muted />
                <Money label="Khách trả cho đơn này" value={formatVnd(s.total)} strong />
              </div>
              <div>
                <Money label="Sàn thu hoa hồng" value={formatVnd(s.commission_amount)} />
                <Money label="Người bán thực nhận" value={formatVnd(s.seller_amount)} strong />
                {s.tracking_code && <Money label="Mã vận đơn" value={s.tracking_code} muted />}
              </div>
            </div>

            {s.shipping_method_name && (
              <div className="mt-3 border-t border-border/60 pt-3">
                <ShippingInfoBlock info={s} pickup={s} tracking={s.tracking_code} status={s.status} shippedAt={s.shipped_at} />
              </div>
            )}

            {s.refunds.length > 0 && (
              <div className="mt-3 border-t border-border/60 pt-3">
                <h3 className="mb-1 text-sm font-semibold">Nhật ký hoàn tiền</h3>
                {s.refunds.map((r) => (
                  <p key={r.id_refund} className="text-xs text-muted-foreground">
                    {formatDateTime(r.created_at)} · {formatVnd(r.amount)} · {r.status}
                    {r.provider_message ? ` · ${r.provider_message}` : ""}
                  </p>
                ))}
              </div>
            )}

            {(s.refund_status === "REQUESTED" || s.refund_status === "FAILED") && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                {s.refund_status === "REQUESTED" ? (
                  <>
                    <Button onClick={() => setAction({ sub: s, kind: "approve" })}>Duyệt hoàn tiền</Button>
                    <Button variant="outline" onClick={() => setAction({ sub: s, kind: "reject" })}>
                      Từ chối
                    </Button>
                  </>
                ) : (
                  <Button onClick={() => setAction({ sub: s, kind: "retry" })}>Gọi lại VNPay</Button>
                )}
              </div>
            )}
          </section>
        );
      })}

      <ConfirmDialog
        open={!!action}
        onOpenChange={(o2) => !o2 && setAction(null)}
        title={action ? `${REFUND_TEXT[action.kind].title}: ${action.sub.sub_order_code}` : ""}
        description={action && REFUND_TEXT[action.kind].description}
        confirmLabel={action ? REFUND_TEXT[action.kind].confirm : "Xác nhận"}
        destructive={action?.kind === "reject"}
        reason={action?.kind === "reject" ? { label: "Lý do từ chối", minLength: 5, placeholder: "Tối thiểu 5 ký tự" } : undefined}
        onConfirm={run}
      />
    </div>
  );
}
