"use client";

// Lệnh rút tiền của người bán: xem số tài khoản để chuyển khoản thủ công, đánh dấu đã chuyển
// (kèm mã giao dịch) hoặc từ chối (tiền và phí được trả lại số dư khả dụng).
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { FilterBar, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { ListToolbar, TableState, type Tab } from "@/components/dashboard/list-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import {
  listAdminWithdrawals,
  markWithdrawalPaid,
  rejectWithdrawal,
  type AdminWithdrawalRow,
} from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/client";
import type { WithdrawalStatus } from "@/lib/api/seller";
import { AK } from "@/lib/admin-queries";
import { formatDateTime, formatVnd } from "@/lib/format";
import type { Tone } from "@/lib/order-status";

const STATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Chờ chuyển khoản", tone: "warning" },
  PAID: { label: "Đã chuyển khoản", tone: "success" },
  REJECTED: { label: "Đã từ chối", tone: "danger" },
  CANCELLED: { label: "Người bán đã hủy", tone: "muted" },
};

const TABS: Tab<WithdrawalStatus>[] = [
  { value: "PENDING", label: "Chờ chuyển khoản" },
  { value: "PAID", label: "Đã chuyển khoản" },
  { value: "REJECTED", label: "Đã từ chối" },
  { value: "CANCELLED", label: "Đã hủy" },
  { label: "Tất cả" },
];

const FIELDS: FilterField[] = [
  { key: "q", type: "text", label: "Tên shop", placeholder: "Ví dụ: Linen Hạ Mộc" },
  { key: "from", type: "date", label: "Tạo lệnh từ ngày" },
  { key: "to", type: "date", label: "Đến ngày" },
];

export function AdminWithdrawals() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<WithdrawalStatus | undefined>("PENDING");
  const [filters, setFilters] = useState<FilterValues>({});
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState<AdminWithdrawalRow | null>(null);
  const [rejecting, setRejecting] = useState<AdminWithdrawalRow | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...AK.withdrawals, status ?? "all", filters, page],
    queryFn: () => listAdminWithdrawals({ status, q: filters.q, from: filters.from, to: filters.to, page }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: AK.withdrawals });

  return (
    <>
      <PageHeader
        eyebrow="Tài chính"
        title="Lệnh rút tiền"
        description="Chuyển khoản cho người bán bằng ứng dụng ngân hàng, sau đó đánh dấu đã chuyển kèm mã giao dịch. Lệnh chờ xử lý xếp cũ nhất trước."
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
              <th className="px-4 py-3 font-semibold">Gian hàng</th>
              <th className="px-4 py-3 font-semibold">Số tiền</th>
              <th className="px-4 py-3 font-semibold">Tài khoản nhận</th>
              <th className="px-4 py-3 font-semibold">Thời gian</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isPending || isError || data.data.length === 0 ? (
              <TableState colSpan={6} isPending={isPending} isError={isError} empty="Không có lệnh rút nào." onRetry={refetch} />
            ) : (
              data.data.map((w) => (
                <tr key={w.id_withdrawal}>
                  <td className="px-4 py-3">{w.shop.shop_name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-semibold tabular-nums">{formatVnd(w.amount)}</p>
                    {Number(w.fee) > 0 && <p className="text-xs text-muted-foreground">Phí {formatVnd(w.fee)}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono">{w.bank_account_number}</p>
                    <p className="text-xs text-muted-foreground">
                      {w.bank_name} · {w.bank_account_name}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                    {formatDateTime(w.created_at)}
                    {w.processed_at && <div>Xử lý {formatDateTime(w.processed_at)}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={STATUS[w.status].tone}>{STATUS[w.status].label}</StatusBadge>
                    {w.transfer_ref && <p className="mt-1 text-xs text-muted-foreground">Mã GD {w.transfer_ref}</p>}
                    {w.reject_reason && <p className="mt-1 text-xs text-rose-700">{w.reject_reason}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {w.status === "PENDING" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" onClick={() => setPaying(w)}>
                          Đã chuyển khoản
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setRejecting(w)}>
                          Từ chối
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={setPage} />}

      <ConfirmDialog
        open={!!paying}
        onOpenChange={(o) => !o && setPaying(null)}
        title={paying ? `Xác nhận đã chuyển ${formatVnd(paying.amount)}` : ""}
        description={
          paying && (
            <>
              Chuyển tới {paying.bank_name}, số tài khoản <b>{paying.bank_account_number}</b>, chủ tài khoản{" "}
              <b>{paying.bank_account_name}</b>. Chỉ đánh dấu sau khi ngân hàng đã báo chuyển thành công.
            </>
          )
        }
        confirmLabel="Đã chuyển khoản"
        reason={{ label: "Mã giao dịch ngân hàng", minLength: 3, placeholder: "Ví dụ FT25123456789" }}
        onConfirm={async (ref) => {
          try {
            await markWithdrawalPaid(paying!.id_withdrawal, ref);
            toast.success("Đã đánh dấu chuyển khoản");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />

      <ConfirmDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        title={rejecting ? `Từ chối lệnh rút ${formatVnd(rejecting.amount)}` : ""}
        description="Số tiền và phí được trả lại số dư khả dụng của shop. Người bán nhận email kèm lý do."
        confirmLabel="Từ chối"
        destructive
        reason={{ label: "Lý do từ chối", minLength: 5, placeholder: "Tối thiểu 5 ký tự" }}
        onConfirm={async (reason) => {
          try {
            await rejectWithdrawal(rejecting!.id_withdrawal, reason);
            toast.success("Đã từ chối lệnh rút");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />
    </>
  );
}
