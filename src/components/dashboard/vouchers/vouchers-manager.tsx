"use client";

// Danh sách voucher theo trạng thái, loại giảm giá, tháng bắt đầu / kết thúc; có thể gom nhóm theo loại giảm giá hoặc theo tháng.
// Tạo, sửa, kết thúc sớm, xóa voucher chưa bắt đầu.
// Dùng chung cho voucher shop (Kênh người bán) và voucher sàn (Trang quản trị): chỉ khác API và chữ hiển thị.
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FilterBar, withAll, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { StatusBadge } from "@/components/order/status-badge";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/client";
import { deleteAdminVoucher, endAdminVoucher, listAdminVouchers } from "@/lib/api/admin";
import { deleteSellerVoucher, endSellerVoucher, listSellerVouchers, type SellerVoucher, type VoucherState } from "@/lib/api/seller";
import { AK } from "@/lib/admin-queries";
import { formatDateTime, formatVnd } from "@/lib/format";
import type { Tone } from "@/lib/order-status";
import { SK } from "@/lib/seller-queries";
import { cn } from "@/lib/utils";
import { VoucherFormDialog } from "./voucher-form-dialog";

/** shop: voucher của một shop (người bán chịu) · platform: voucher sàn (sàn chịu) */
export type VoucherScope = "shop" | "platform";

const CONFIG = {
  shop: {
    key: SK.vouchers,
    eyebrow: "Khuyến mãi",
    title: "Voucher của shop",
    description: "Người mua nhập mã ở bước thanh toán. Shop chịu phần giảm giá của voucher shop.",
    createLabel: "Tạo voucher",
    empty: "Chưa có voucher nào.",
    list: listSellerVouchers,
    end: endSellerVoucher,
    remove: deleteSellerVoucher,
  },
  platform: {
    key: AK.vouchers,
    eyebrow: "Khuyến mãi",
    title: "Voucher sàn",
    description: "Dùng được cho mọi shop, tính trên tổng tiền hàng sau voucher shop. Sàn chịu phần giảm giá này.",
    createLabel: "Tạo voucher sàn",
    empty: "Chưa có voucher sàn nào.",
    list: listAdminVouchers,
    end: endAdminVoucher,
    remove: deleteAdminVoucher,
  },
} as const;

const TABS = [
  { value: undefined, label: "Tất cả" },
  { value: "ongoing", label: "Đang diễn ra" },
  { value: "upcoming", label: "Sắp diễn ra" },
  { value: "ended", label: "Đã kết thúc" },
] as const;

export const STATE: Record<VoucherState, { label: string; tone: Tone }> = {
  ONGOING: { label: "Đang diễn ra", tone: "success" },
  UPCOMING: { label: "Sắp diễn ra", tone: "info" },
  ENDED: { label: "Đã kết thúc", tone: "muted" },
};

export function voucherValue(v: Pick<SellerVoucher, "discount_type" | "discount_value" | "max_discount">) {
  return v.discount_type === "PERCENT"
    ? `Giảm ${Number(v.discount_value)}%${v.max_discount ? `, tối đa ${formatVnd(v.max_discount)}` : ""}`
    : `Giảm ${formatVnd(v.discount_value)}`;
}

type Group = "discount_type" | "start_month" | "end_month";

const FIELDS: FilterField[] = [
  { key: "q", type: "text", label: "Mã hoặc tên voucher", placeholder: "Ví dụ: SALE12" },
  {
    key: "discount_type",
    type: "select",
    label: "Loại giảm giá",
    options: withAll("Mọi loại", [
      { value: "FIXED", label: "Giảm số tiền cố định" },
      { value: "PERCENT", label: "Giảm theo phần trăm" },
    ]),
  },
  { key: "start_month", type: "month", label: "Bắt đầu trong tháng" },
  { key: "end_month", type: "month", label: "Kết thúc trong tháng" },
  {
    key: "group",
    type: "select",
    label: "Gom nhóm theo",
    options: withAll("Không gom nhóm", [
      { value: "discount_type", label: "Loại giảm giá" },
      { value: "start_month", label: "Tháng bắt đầu" },
      { value: "end_month", label: "Tháng kết thúc" },
    ]),
  },
];

const TYPE_LABEL = { FIXED: "Giảm số tiền cố định", PERCENT: "Giảm theo phần trăm" } as const;

// Tháng (yyyy-MM) theo giờ Việt Nam, khớp cách backend chia nhóm
const monthOf = (iso: string) => new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 7);

function groupKey(v: SellerVoucher, group: Group) {
  return group === "discount_type" ? v.discount_type : monthOf(group === "start_month" ? v.start_at : v.end_at);
}

function groupLabel(key: string, group: Group) {
  if (group === "discount_type") return TYPE_LABEL[key as keyof typeof TYPE_LABEL] ?? key;
  const [y, m] = key.split("-");
  return `${group === "start_month" ? "Bắt đầu" : "Kết thúc"} tháng ${m}/${y}`;
}

export function VouchersManager({ scope }: { scope: VoucherScope }) {
  const cfg = CONFIG[scope];
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof TABS)[number]["value"]>(undefined);
  const [filters, setFilters] = useState<FilterValues>({});
  const [page, setPage] = useState(1);
  const group = (filters.group || undefined) as Group | undefined;
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...cfg.key, status ?? "all", filters, page],
    queryFn: () =>
      cfg.list({
        status,
        q: filters.q,
        discount_type: filters.discount_type as "FIXED" | "PERCENT" | undefined,
        start_month: filters.start_month,
        end_month: filters.end_month,
        group,
        page,
      }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: cfg.key });

  const [form, setForm] = useState<{ voucher?: SellerVoucher } | null>(null);
  const [ending, setEnding] = useState<SellerVoucher | null>(null);
  const [deleting, setDeleting] = useState<SellerVoucher | null>(null);

  return (
    <>
      <PageHeader
        eyebrow={cfg.eyebrow}
        title={cfg.title}
        description={cfg.description}
        actions={
          <Button onClick={() => setForm({})}>
            <Plus className="size-4" /> {cfg.createLabel}
          </Button>
        }
      />

      <FilterBar
        fields={FIELDS}
        values={filters}
        onApply={(v) => {
          setFilters(v);
          setPage(1);
        }}
      />

      <div className="mb-4">
        <nav className="flex w-fit flex-wrap gap-1 rounded-xl bg-card p-1 shadow-sm" aria-label="Trạng thái voucher">
          {TABS.map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={t.value === status}
              onClick={() => {
                setStatus(t.value);
                setPage(1);
              }}
              className={cn("rounded-lg px-3 py-1.5 text-sm", t.value === status ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted")}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="overflow-x-auto rounded-xl bg-card shadow-sm">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
              <th className="px-4 py-3 font-semibold">Mã / Tên</th>
              <th className="px-4 py-3 font-semibold">Mức giảm</th>
              <th className="px-4 py-3 font-semibold">Đơn tối thiểu</th>
              <th className="px-4 py-3 font-semibold">Đã dùng</th>
              <th className="px-4 py-3 font-semibold">Thời gian</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isPending ? (
              <tr>
                <td colSpan={7} className="p-6">
                  <div className="h-32 animate-pulse rounded-lg bg-muted" />
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={7} className="p-10 text-center">
                  <Button onClick={() => refetch()}>Thử lại</Button>
                </td>
              </tr>
            ) : data.data.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-muted-foreground">
                  {cfg.empty}
                </td>
              </tr>
            ) : (
              data.data.flatMap((v, i) => {
                // Chỉ chia nhóm khi dữ liệu đã tải về đúng kiểu gom (meta.groups có mặt). Khi vừa đổi cách gom,
                // react-query còn giữ trang cũ chưa xếp theo nhóm; chia nhóm trên đó sẽ ra tiêu đề lặp.
                const key = group && data.meta.groups ? groupKey(v, group) : null;
                const header =
                  group && key && (i === 0 || groupKey(data.data[i - 1], group) !== key) ? (
                    <tr key={`g-${v.id_voucher}`} className="bg-surface-low">
                      <td colSpan={7} className="px-4 py-2 text-xs font-semibold tracking-wide uppercase">
                        {groupLabel(key, group)}
                        <span className="ml-2 font-normal text-muted-foreground">
                          {data.meta.groups?.find((g) => g.key === key)?.count ?? ""} voucher
                        </span>
                      </td>
                    </tr>
                  ) : null;
                return [header, (
                <tr key={v.id_voucher}>
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-primary">{v.code}</p>
                    <p className="text-xs text-muted-foreground">{v.name}</p>
                  </td>
                  <td className="px-4 py-3">{voucherValue(v)}</td>
                  <td className="px-4 py-3">{Number(v.min_order_value) > 0 ? formatVnd(v.min_order_value) : "Không"}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {v.used_count}/{v.usage_limit}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                    {formatDateTime(v.start_at)}
                    <br />→ {formatDateTime(v.end_at)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={STATE[v.state].tone}>{STATE[v.state].label}</StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {v.state !== "ENDED" && (
                        <Button size="icon" variant="ghost" onClick={() => setForm({ voucher: v })} aria-label={`Sửa ${v.code}`} title="Sửa">
                          <Pencil className="size-4" />
                        </Button>
                      )}
                      {v.state === "ONGOING" && (
                        <Button size="icon" variant="ghost" onClick={() => setEnding(v)} aria-label={`Kết thúc ${v.code}`} title="Kết thúc sớm">
                          <Square className="size-4" />
                        </Button>
                      )}
                      {v.state === "UPCOMING" && (
                        <Button size="icon" variant="ghost" onClick={() => setDeleting(v)} aria-label={`Xóa ${v.code}`} title="Xóa">
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
                )];
              })
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={setPage} />}

      {form && <VoucherFormDialog scope={scope} voucher={form.voucher} onClose={() => setForm(null)} onSaved={refresh} />}
      <ConfirmDialog
        open={!!ending}
        onOpenChange={(o) => !o && setEnding(null)}
        title={`Kết thúc sớm voucher ${ending?.code ?? ""}?`}
        description="Người mua không dùng được mã này nữa. Đơn đã dùng mã không bị ảnh hưởng."
        confirmLabel="Kết thúc"
        destructive
        onConfirm={async () => {
          try {
            await cfg.end(ending!.id_voucher);
            toast.success("Đã kết thúc voucher");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Xóa voucher ${deleting?.code ?? ""}?`}
        confirmLabel="Xóa"
        destructive
        onConfirm={async () => {
          try {
            await cfg.remove(deleting!.id_voucher);
            toast.success("Đã xóa voucher");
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
