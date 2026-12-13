"use client";

// Ví người bán: tạm giữ (đơn đã giao), khả dụng (đơn hoàn tất), rút tiền về ngân hàng, lịch sử giao dịch và lệnh rút.
import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Landmark, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { FilterBar, withAll, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { StatusBadge } from "@/components/order/status-badge";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/client";
import {
  cancelWithdrawal,
  createWithdrawal,
  getWallet,
  listLedger,
  listWithdrawals,
  type LedgerType,
  type Withdrawal,
  type WithdrawalStatus,
} from "@/lib/api/seller";
import { formatDateTime, formatVnd } from "@/lib/format";
import type { Tone } from "@/lib/order-status";
import { SK } from "@/lib/seller-queries";
import { cn } from "@/lib/utils";

const LEDGER: Record<LedgerType, string> = {
  ORDER_DELIVERED: "Đơn giao thành công (tạm giữ)",
  ORDER_COMPLETED: "Đơn hoàn tất",
  WITHDRAWAL: "Rút tiền",
  WITHDRAWAL_FEE: "Phí rút tiền",
  WITHDRAWAL_REVERSAL: "Hoàn tiền lệnh rút",
  FEE_REVERSAL: "Hoàn phí rút",
};
const WSTATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "Chờ chuyển khoản", tone: "warning" },
  PAID: { label: "Đã chuyển", tone: "success" },
  REJECTED: { label: "Bị từ chối", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "muted" },
};

const LEDGER_FILTERS: FilterField[] = [
  { key: "type", type: "select", label: "Loại giao dịch", options: withAll("Tất cả loại", Object.entries(LEDGER).map(([value, label]) => ({ value, label }))) },
  { key: "from", type: "date", label: "Từ ngày" },
  { key: "to", type: "date", label: "Đến ngày" },
];
const WITHDRAWAL_FILTERS: FilterField[] = [
  { key: "status", type: "select", label: "Trạng thái", options: withAll("Mọi trạng thái", Object.entries(WSTATUS).map(([value, s]) => ({ value, label: s.label }))) },
  { key: "from", type: "date", label: "Từ ngày" },
  { key: "to", type: "date", label: "Đến ngày" },
];
// Khoảng ngày ngược (từ sau đến) thì backend trả lỗi, nên không gửi lên
const validRange = (f: FilterValues) => !f.from || !f.to || f.from <= f.to;
const rangeError = <p className="mx-4 mb-3 text-xs text-destructive">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>;
const INNER_FILTER = "m-4 mb-3 bg-surface-low shadow-none";

export function SellerWallet() {
  const qc = useQueryClient();
  const wallet = useQuery({ queryKey: SK.wallet, queryFn: getWallet });
  const [bucket, setBucket] = useState<"PENDING" | "AVAILABLE" | undefined>();
  const [lPage, setLPage] = useState(1);
  const [lFilters, setLFilters] = useState<FilterValues>({});
  const ledger = useQuery({
    queryKey: [...SK.wallet, "ledger", bucket ?? "all", lFilters, lPage],
    queryFn: () => listLedger({ bucket, type: lFilters.type as LedgerType | undefined, from: lFilters.from, to: lFilters.to, page: lPage }),
    enabled: validRange(lFilters),
    placeholderData: keepPreviousData,
  });
  const [wPage, setWPage] = useState(1);
  const [wFilters, setWFilters] = useState<FilterValues>({});
  const withdrawals = useQuery({
    queryKey: [...SK.wallet, "withdrawals", wFilters, wPage],
    queryFn: () => listWithdrawals({ status: wFilters.status as WithdrawalStatus | undefined, from: wFilters.from, to: wFilters.to, page: wPage }),
    enabled: validRange(wFilters),
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: SK.wallet });

  // Mỗi lần mở form rút dùng một Idempotency-Key; rút xong thì đổi key mới
  const [amount, setAmount] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const withdraw = useMutation({
    mutationFn: () => createWithdrawal(Number(amount), key),
    onSuccess: (w) => {
      toast.success(`Đã gửi lệnh rút ${formatVnd(w.amount)}, chờ sàn chuyển khoản`);
      setAmount("");
      setKey(crypto.randomUUID());
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const [cancelling, setCancelling] = useState<Withdrawal | null>(null);

  const w = wallet.data;
  const amt = Number(amount);
  const fee = w?.withdrawal.next_fee ?? 0;
  const amountError = !amount
    ? null
    : !Number.isInteger(amt) || amt <= 0
      ? "Nhập số nguyên dương"
      : w && amt < w.withdrawal.min_amount
        ? `Tối thiểu ${formatVnd(w.withdrawal.min_amount)}`
        : w && amt + fee > Number(w.available_balance)
          ? "Vượt số dư khả dụng (gồm phí)"
          : w && amt > w.withdrawal.remaining_today
            ? `Hôm nay còn rút được ${formatVnd(w.withdrawal.remaining_today)}`
            : null;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Tài chính" title="Ví và rút tiền" description="Tiền đơn hàng vào tạm giữ khi giao thành công, chuyển sang khả dụng khi đơn hoàn tất." />

      <div className="grid gap-4 md:grid-cols-2">
        <StatCard label="Số dư khả dụng" value={w ? formatVnd(w.available_balance) : "–"} hint="Rút được về ngân hàng" icon={Wallet} accent />
        <StatCard label="Tạm giữ" value={w ? formatVnd(w.pending_balance) : "–"} hint="Đơn đã giao, chờ người mua xác nhận" icon={Clock} />
      </div>

      <section className="grid gap-6 rounded-xl bg-card p-5 shadow-sm lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-lg font-medium">Rút tiền</h2>
          {!w ? (
            <div className="h-32 animate-pulse rounded-lg bg-muted" />
          ) : !w.bank ? (
            <p className="text-sm text-muted-foreground">
              Shop chưa có tài khoản ngân hàng.{" "}
              <Link href="/seller/settings" className="text-primary hover:underline">
                Thêm trong Hồ sơ cửa hàng
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm">
                <Landmark className="size-4 text-primary" /> {w.bank.bank_name} · {w.bank.bank_account_number} · {w.bank.bank_account_name}
              </p>
              {w.withdrawal.locked_until && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  Vừa đổi tài khoản ngân hàng: rút tiền mở lại lúc {formatDateTime(w.withdrawal.locked_until)}.
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!amountError && amount) withdraw.mutate();
                }}
                className="flex flex-wrap items-start gap-2"
              >
                <div className="flex-1">
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`Số tiền (tối thiểu ${formatVnd(w.withdrawal.min_amount)})`}
                    aria-label="Số tiền rút"
                    aria-invalid={!!amountError}
                    className="h-10 bg-surface-low"
                  />
                  {amountError && <p className="mt-1 text-xs text-destructive">{amountError}</p>}
                </div>
                <Button type="button" variant="outline" className="h-10" onClick={() => setAmount(String(Math.max(0, Math.min(Number(w.available_balance) - fee, w.withdrawal.remaining_today))))}>
                  Rút hết
                </Button>
                <Button type="submit" className="h-10" disabled={!amount || !!amountError || withdraw.isPending || !!w.withdrawal.locked_until}>
                  {withdraw.isPending && <Loader2 className="size-4 animate-spin" />} Rút tiền
                </Button>
              </form>
            </>
          )}
        </div>
        {w && (
          <dl className="grid grid-cols-2 gap-3 self-start text-sm">
            <Info label="Phí lần rút tới" value={fee === 0 ? "Miễn phí" : formatVnd(fee)} hint="Lần đầu mỗi tháng miễn phí" />
            <Info label="Hạn mức ngày" value={formatVnd(w.withdrawal.daily_limit)} />
            <Info label="Đã rút hôm nay" value={formatVnd(w.withdrawal.withdrawn_today)} />
            <Info label="Lệnh chờ chuyển" value={String(w.withdrawal.pending_count)} />
          </dl>
        )}
      </section>

      <section className="rounded-xl bg-card shadow-sm">
        <h2 className="border-b border-border/60 px-5 py-3 text-lg font-medium">Lệnh rút tiền</h2>
        <FilterBar
          fields={WITHDRAWAL_FILTERS}
          values={wFilters}
          className={INNER_FILTER}
          onApply={(v) => {
            setWFilters(v);
            setWPage(1);
          }}
        />
        {!validRange(wFilters) ? (
          rangeError
        ) : withdrawals.isPending ? (
          <div className="m-4 h-24 animate-pulse rounded-lg bg-muted" />
        ) : !withdrawals.data?.data.length ? (
          <p className="p-6 text-center text-sm text-muted-foreground">{Object.keys(wFilters).length ? "Không có lệnh rút nào khớp bộ lọc." : "Chưa có lệnh rút nào."}</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {withdrawals.data.data.map((x) => (
              <li key={x.id_withdrawal} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {formatVnd(x.amount)} {Number(x.fee) > 0 && <span className="text-xs font-normal text-muted-foreground">+ phí {formatVnd(x.fee)}</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(x.created_at)} · {x.bank_name} {x.bank_account_number}
                    {x.transfer_ref && ` · Mã giao dịch ${x.transfer_ref}`}
                    {x.reject_reason && ` · Lý do: ${x.reject_reason}`}
                  </p>
                </div>
                <StatusBadge tone={WSTATUS[x.status].tone}>{WSTATUS[x.status].label}</StatusBadge>
                {x.status === "PENDING" && (
                  <Button size="sm" variant="outline" onClick={() => setCancelling(x)}>
                    Hủy lệnh
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {withdrawals.data && <Pager page={wPage} totalPages={withdrawals.data.meta.total_pages} onPage={setWPage} />}
      </section>

      <section className="rounded-xl bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
          <h2 className="text-lg font-medium">Lịch sử giao dịch</h2>
          <div className="flex gap-1">
            {[
              { v: undefined, l: "Tất cả" },
              { v: "AVAILABLE" as const, l: "Khả dụng" },
              { v: "PENDING" as const, l: "Tạm giữ" },
            ].map((t) => (
              <button
                key={t.l}
                type="button"
                aria-pressed={bucket === t.v}
                onClick={() => {
                  setBucket(t.v);
                  setLPage(1);
                }}
                className={cn("rounded-lg px-3 py-1 text-sm", bucket === t.v ? "bg-brand-soft font-semibold text-primary" : "hover:bg-muted")}
              >
                {t.l}
              </button>
            ))}
          </div>
        </div>
        <FilterBar
          fields={LEDGER_FILTERS}
          values={lFilters}
          className={INNER_FILTER}
          onApply={(v) => {
            setLFilters(v);
            setLPage(1);
          }}
        />
        {!validRange(lFilters) ? (
          rangeError
        ) : ledger.isPending ? (
          <div className="m-4 h-32 animate-pulse rounded-lg bg-muted" />
        ) : !ledger.data?.data.length ? (
          <p className="p-6 text-center text-sm text-muted-foreground">{bucket || Object.keys(lFilters).length ? "Không có giao dịch nào khớp bộ lọc." : "Chưa có giao dịch nào."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-semibold">Thời gian</th>
                  <th className="px-5 py-2 font-semibold">Nội dung</th>
                  <th className="px-5 py-2 font-semibold">Quỹ</th>
                  <th className="px-5 py-2 text-right font-semibold">Số tiền</th>
                  <th className="px-5 py-2 text-right font-semibold">Số dư sau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {ledger.data.data.map((e) => {
                  const plus = Number(e.amount) > 0;
                  return (
                    <tr key={e.id_ledger_entry}>
                      <td className="px-5 py-2 whitespace-nowrap text-muted-foreground">{formatDateTime(e.created_at)}</td>
                      <td className="px-5 py-2">
                        {LEDGER[e.type]}
                        {e.sub_order && (
                          <Link href={`/seller/orders/${e.sub_order.id_sub_order}`} className="ml-1 text-primary hover:underline">
                            #{e.sub_order.sub_order_code}
                          </Link>
                        )}
                      </td>
                      <td className="px-5 py-2">{e.bucket === "AVAILABLE" ? "Khả dụng" : "Tạm giữ"}</td>
                      <td className={cn("px-5 py-2 text-right font-semibold tabular-nums", plus ? "text-emerald-700" : "text-destructive")}>
                        {plus ? "+" : ""}
                        {formatVnd(e.amount)}
                      </td>
                      <td className="px-5 py-2 text-right tabular-nums text-muted-foreground">{formatVnd(e.balance_after)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {ledger.data && <Pager page={lPage} totalPages={ledger.data.meta.total_pages} onPage={setLPage} />}
      </section>

      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(o) => !o && setCancelling(null)}
        title={`Hủy lệnh rút ${cancelling ? formatVnd(cancelling.amount) : ""}?`}
        description="Số tiền và phí (nếu có) được trả lại số dư khả dụng."
        confirmLabel="Hủy lệnh"
        destructive
        onConfirm={async () => {
          try {
            await cancelWithdrawal(cancelling!.id_withdrawal);
            toast.success("Đã hủy lệnh rút");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />
    </div>
  );
}

function Info({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg bg-surface-low p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
