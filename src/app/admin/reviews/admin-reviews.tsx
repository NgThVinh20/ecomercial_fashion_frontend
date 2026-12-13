"use client";

// Đánh giá toàn sàn: lọc theo trạng thái, số sao, tên sản phẩm, tên shop và khoảng ngày viết, ẩn đánh giá vi phạm
// (kèm lý do, điểm sản phẩm được tính lại) hoặc hiện lại.
import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog";
import { FilterBar, withAll, type FilterField, type FilterValues } from "@/components/dashboard/filter-bar";
import { ListToolbar, TableState, type Tab } from "@/components/dashboard/list-toolbar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pager } from "@/components/dashboard/pager";
import { StatusBadge } from "@/components/order/status-badge";
import { Button } from "@/components/ui/button";
import { hideReview, listAdminReviews, unhideReview, type AdminReview } from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/client";
import { AK } from "@/lib/admin-queries";
import { formatDateTime } from "@/lib/format";

type ReviewStatus = "VISIBLE" | "HIDDEN";

const TABS: Tab<ReviewStatus>[] = [
  { label: "Tất cả" },
  { value: "VISIBLE", label: "Đang hiện" },
  { value: "HIDDEN", label: "Đã ẩn" },
];

const FIELDS: FilterField[] = [
  { key: "q", type: "text", label: "Tên sản phẩm", placeholder: "Ví dụ: đầm linen" },
  { key: "shop_q", type: "text", label: "Tên shop", placeholder: "Ví dụ: Linen Hạ Mộc" },
  {
    key: "rating",
    type: "select",
    label: "Số sao",
    options: withAll("Mọi số sao", [5, 4, 3, 2, 1].map((r) => ({ value: String(r), label: `${r} sao` }))),
  },
  { key: "from", type: "date", label: "Viết từ ngày" },
  { key: "to", type: "date", label: "Đến ngày" },
];

export function AdminReviews() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<ReviewStatus | undefined>();
  const [filters, setFilters] = useState<FilterValues>({});
  const [page, setPage] = useState(1);
  const [hiding, setHiding] = useState<AdminReview | null>(null);
  const [showing, setShowing] = useState<AdminReview | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [...AK.reviews, status ?? "all", filters, page],
    queryFn: () =>
      listAdminReviews({
        status,
        rating: filters.rating ? Number(filters.rating) : undefined,
        q: filters.q,
        shop_q: filters.shop_q,
        from: filters.from,
        to: filters.to,
        page,
      }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: AK.reviews });

  return (
    <>
      <PageHeader
        eyebrow="Kiểm duyệt"
        title="Đánh giá sản phẩm"
        description="Ẩn đánh giá có nội dung vi phạm. Điểm trung bình của sản phẩm được tính lại ngay sau khi ẩn hoặc hiện lại."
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
        <table className="w-full min-w-[880px] text-sm">
          <thead>
            <tr className="border-b border-border/60 text-left text-xs tracking-wider text-muted-foreground uppercase">
              <th className="px-4 py-3 font-semibold">Sản phẩm</th>
              <th className="px-4 py-3 font-semibold">Nội dung</th>
              <th className="px-4 py-3 font-semibold">Người đánh giá</th>
              <th className="px-4 py-3 font-semibold">Trạng thái</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {isPending || isError || data.data.length === 0 ? (
              <TableState colSpan={5} isPending={isPending} isError={isError} empty="Không có đánh giá nào." onRetry={refetch} />
            ) : (
              data.data.map((r) => (
                <tr key={r.id_review}>
                  <td className="px-4 py-3">
                    <Link href={`/products/${r.product.id_product}`} target="_blank" className="font-medium hover:text-primary">
                      {r.product.product_name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{r.shop.shop_name}</p>
                  </td>
                  <td className="max-w-md px-4 py-3">
                    <p className="flex items-center gap-1 font-semibold">
                      <Star className="size-4 fill-amber-400 text-amber-400" />
                      {r.rating}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {r.color}, {r.size}
                      </span>
                    </p>
                    {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
                    {r.images.length > 0 && (
                      <div className="mt-2 flex gap-1">
                        {r.images.slice(0, 3).map((src) => (
                          <span key={src} className="relative size-12 overflow-hidden rounded-md bg-surface-low">
                            <Image src={src} alt="" fill sizes="48px" className="object-cover" />
                          </span>
                        ))}
                      </div>
                    )}
                    {r.hidden_reason && <p className="mt-1 text-xs text-rose-700">Lý do ẩn: {r.hidden_reason}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p>{r.user.fullname}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(r.created_at)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={r.status === "VISIBLE" ? "success" : "muted"}>
                      {r.status === "VISIBLE" ? "Đang hiện" : "Đã ẩn"}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      {r.status === "VISIBLE" ? (
                        <Button size="sm" variant="outline" onClick={() => setHiding(r)}>
                          Ẩn
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => setShowing(r)}>
                          Hiện lại
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} totalPages={data.meta.total_pages} onPage={setPage} />}

      <ConfirmDialog
        open={!!hiding}
        onOpenChange={(o) => !o && setHiding(null)}
        title="Ẩn đánh giá này?"
        description="Đánh giá không còn hiển thị ở trang sản phẩm và điểm trung bình được tính lại."
        confirmLabel="Ẩn đánh giá"
        destructive
        reason={{ label: "Lý do ẩn", minLength: 5, placeholder: "Tối thiểu 5 ký tự" }}
        onConfirm={async (reason) => {
          try {
            await hideReview(hiding!.id_review, reason);
            toast.success("Đã ẩn đánh giá");
            refresh();
          } catch (err) {
            toast.error(errorMessage(err));
            throw err;
          }
        }}
      />

      <ConfirmDialog
        open={!!showing}
        onOpenChange={(o) => !o && setShowing(null)}
        title="Hiện lại đánh giá này?"
        description="Đánh giá hiển thị trở lại ở trang sản phẩm và được tính vào điểm trung bình."
        confirmLabel="Hiện lại"
        onConfirm={async () => {
          try {
            await unhideReview(showing!.id_review);
            toast.success("Đã hiện lại đánh giá");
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
