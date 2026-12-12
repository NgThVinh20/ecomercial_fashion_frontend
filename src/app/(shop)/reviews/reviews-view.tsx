"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, EyeOff, MessageSquareText } from "lucide-react";
import { RatingStars } from "@/components/catalog/rating-stars";
import { ItemThumb } from "@/components/order/item-thumb";
import { Button } from "@/components/ui/button";
import { listMyReviews, listPendingReviews, type PendingReviewItem } from "@/lib/api/reviews";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { WriteReviewDialog } from "./write-review-dialog";

export function ReviewsView() {
  const tab = useSearchParams().get("tab") === "done" ? "done" : "pending";
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-5 text-2xl font-medium tracking-tight sm:text-3xl">Đánh giá sản phẩm</h1>
      <nav className="mb-5 flex gap-1 border-b border-border/70" aria-label="Loại đánh giá">
        {[
          { key: "pending", label: "Chờ đánh giá", href: "/reviews" },
          { key: "done", label: "Đã đánh giá", href: "/reviews?tab=done" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm",
              tab === t.key ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === "pending" ? <PendingList /> : <DoneList />}
    </div>
  );
}

function PendingList() {
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState<PendingReviewItem | null>(null);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["reviews", "pending", page],
    queryFn: () => listPendingReviews(page),
    placeholderData: keepPreviousData,
  });
  if (isPending) return <ListSkeleton />;
  if (isError) return <ErrorBox onRetry={refetch} />;
  if (data.data.length === 0)
    return <Empty text="Không có sản phẩm nào chờ đánh giá. Sản phẩm sẽ hiện ở đây khi đơn hàng hoàn tất." />;

  return (
    <>
      <ul className="space-y-3">
        {data.data.map((i) => (
          <li key={i.id_sub_order_item} className="flex flex-wrap items-center gap-3 rounded-xl bg-card p-4 shadow-sm">
            <Link href={`/products/${i.id_product}`}>
              <ItemThumb src={i.image_url} alt={i.product_name} className="size-16" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${i.id_product}`} className="line-clamp-1 text-sm font-medium hover:text-primary">
                {i.product_name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {i.color}, {i.size} · {i.sub_order.shop.shop_name}
              </p>
              <p className="text-xs text-muted-foreground">
                Đơn {i.sub_order.sub_order_code}
                {i.sub_order.completed_at && ` · hoàn tất ${formatDate(i.sub_order.completed_at)}`}
              </p>
            </div>
            <Button onClick={() => setWriting(i)}>Viết đánh giá</Button>
          </li>
        ))}
      </ul>
      <Pager page={page} total={data.meta.total_pages} onPage={setPage} />
      {writing && <WriteReviewDialog item={writing} onClose={() => setWriting(null)} />}
    </>
  );
}

function DoneList() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["reviews", "mine", page],
    queryFn: () => listMyReviews(page),
    placeholderData: keepPreviousData,
  });
  if (isPending) return <ListSkeleton />;
  if (isError) return <ErrorBox onRetry={refetch} />;
  if (data.data.length === 0) return <Empty text="Bạn chưa viết đánh giá nào." />;

  return (
    <>
      <ul className="space-y-3">
        {data.data.map((r) => (
          <li key={r.id_review} className="space-y-2 rounded-xl bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <Link href={`/products/${r.product.id_product}`}>
                <ItemThumb src={r.product.image} alt={r.product.product_name} className="size-12" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/products/${r.product.id_product}`} className="line-clamp-1 text-sm font-medium hover:text-primary">
                  {r.product.product_name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {r.color}, {r.size} · {formatDate(r.created_at)}
                </p>
              </div>
              <RatingStars value={r.rating} />
            </div>
            {r.status === "HIDDEN" && (
              <p className="flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                <EyeOff className="size-3.5" /> Đánh giá đã bị ẩn{r.hidden_reason && `: ${r.hidden_reason}`}
              </p>
            )}
            {r.comment && <p className="text-sm whitespace-pre-line">{r.comment}</p>}
            {r.images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {r.images.map((src, i) => (
                  <span key={src} className="relative size-16 overflow-hidden rounded-lg bg-surface-low">
                    <Image src={src} alt={`Ảnh ${i + 1}`} fill sizes="64px" className="object-cover" />
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pager page={page} total={data.meta.total_pages} onPage={setPage} />
    </>
  );
}

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  if (total <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-4 text-sm">
      <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước">
        <ChevronLeft className="size-4" />
      </Button>
      <span>
        Trang {page}/{total}
      </span>
      <Button variant="ghost" size="icon" disabled={page >= total} onClick={() => onPage(page + 1)} aria-label="Trang sau">
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-card p-12 text-center shadow-sm">
      <MessageSquareText className="size-10 text-primary/40" />
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-xl bg-card p-10 text-center shadow-sm">
      <p className="mb-3 text-muted-foreground">Không tải được dữ liệu.</p>
      <Button onClick={onRetry}>Thử lại</Button>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}
