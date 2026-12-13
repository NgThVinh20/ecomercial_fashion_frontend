"use client";

// Đơn toàn sàn (gồm hoàn tiền): lọc theo trạng thái đơn, tình trạng hoàn tiền, phương thức thanh toán, tên shop,
// khoảng ngày đặt; tìm theo mã đơn hoặc email người mua.
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { FilterBar, withAll, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { ListToolbar, TableState, type Tab } from "@/components/dashboard/list-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { StatusBadge } from "@/components/order/status-badge";
import { listAdminOrders } from "@/lib/api/admin";
import type { RefundStatus, SubOrderStatus } from "@/lib/api/orders";
import { AK } from "@/lib/admin-queries";
import { formatDateTime, formatVnd } from "@/lib/format";
import { PAYMENT_METHOD, REFUND_STATUS, SUB_ORDER_STATUS } from "@/lib/order-status";

const TABS: Tab<SubOrderStatus>[] = [
  { label: "Tất cả" },
  { value: "PENDING", label: "Chờ xác nhận" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "COMPLETED", label: "Hoàn tất" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "RETURNED", label: "Giao thất bại" },
];

const FIELDS: FilterField[] = [
  { key: "q", type: "text", label: "Mã đơn hoặc email người mua", placeholder: "Ví dụ: khach-an@..." },
  { key: "shop_q", type: "text", label: "Tên shop", placeholder: "Ví dụ: Denim Garage" },
  {
    key: "refund",
    type: "select",
    label: "Hoàn tiền",
    options: withAll("Mọi tình trạng hoàn tiền", [
      { value: "REQUESTED", label: "Chờ duyệt hoàn tiền" },
      { value: "FAILED", label: "Hoàn tiền lỗi" },
      { value: "PROCESSING", label: "Đang hoàn tiền" },
      { value: "REFUNDED", label: "Đã hoàn tiền" },
      { value: "REJECTED", label: "Đã từ chối" },
    ]),
  },
  {
    key: "payment",
    type: "select",
    label: "Thanh toán",
    options: withAll("Mọi phương thức", [
      { value: "COD", label: "COD" },
      { value: "VNPAY", label: "VNPay" },
    ]),
  },
  { key: "from", type: "date", label: "Đặt từ ngày" },
  { key: "to", type: "date", label: "Đến ngày" },
];

export function AdminOrders() {
  const [status, setStatus] = useState<SubOrderStatus | undefined>();
  const [filters, setFilters] = useState<FilterValues>({});
  const [page, setPage] = useState(1);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...AK.orders, status ?? "all", filters, page],
    queryFn: () =>
      listAdminOrders({
        status,
        refund_status: filters.refund as RefundStatus | undefined,
        q: filters.q,
        shop_q: filters.shop_q,
        payment_method: filters.payment as "COD" | "VNPAY" | undefined,
        from: filters.from,
        to: filters.to,
        page,
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        eyebrow="Vận hành"
        title="Đơn hàng toàn sàn"
        description="Mỗi dòng là một đơn con của một shop. Mở chi tiết để xem tiền hàng, hoa hồng và xử lý hoàn tiền."
      />

      <FilterBar
        fields={FIELDS}
        values={filters}
        onApply={(v) => {
          setFilters(v);
          setPage(1);
        }}
      />

      <ListToolbar
        tabs={TABS}
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
      />

      <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
              <th className="px-4 py-3 font-semibold">Đơn con</th>
              <th className="px-4 py-3 font-semibold">Gian hàng</th>
              <th className="px-4 py-3 font-semibold">Người mua</th>
              <th className="px-4 py-3 font-semibold">Tiền</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isPending || isError || data.data.length === 0 ? (
              <TableState colSpan={6} isPending={isPending} isError={isError} empty="Không có đơn nào." onRetry={refetch} />
            ) : (
              data.data.map((o) => (
                <tr key={o.id_sub_order}>
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold">{o.sub_order_code}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(o.created_at)}</p>
                  </td>
                  <td className="px-4 py-3">{o.shop.shop_name}</td>
                  <td className="px-4 py-3">
                    <p>{o.order.user.fullname}</p>
                    <p className="text-xs text-muted-foreground">{o.order.user.email}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-semibold">{formatVnd(o.total)}</p>
                    <p className="text-xs text-muted-foreground">{PAYMENT_METHOD[o.order.payment_method]}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
                      <StatusBadge tone={SUB_ORDER_STATUS[o.status].tone}>{SUB_ORDER_STATUS[o.status].label}</StatusBadge>
                      {o.refund_status !== "NONE" && (
                        <StatusBadge tone={REFUND_STATUS[o.refund_status].tone}>{REFUND_STATUS[o.refund_status].label}</StatusBadge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/orders/${o.order.id_order}`} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
                      Chi tiết
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={setPage} />}
    </>
  );
}
