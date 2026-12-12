"use client";

// Đánh giá của sản phẩm (GET /products/:id/reviews): tóm tắt số sao + lọc theo sao / có ảnh + phân trang.
// Người mua viết đánh giá ở trang đơn hàng sau khi đơn hoàn tất (nhánh checkout).
import { useState } from "react";
import Image from "next/image";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, MessageSquareText } from "lucide-react";
import { RatingStars } from "@/components/catalog/rating-stars";
import type { PageMeta, Review, ReviewSummary } from "@/lib/api/catalog-types";
import { apiRaw } from "@/lib/api/client";
import { formatDate, formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

type Filter = { rating?: number; has_images?: "true" };
type Res = { data: Review[]; meta: PageMeta; summary: ReviewSummary };

export function ProductReviews({ productId }: { productId: number }) {
  const [filter, setFilter] = useState<Filter>({});
  const [page, setPage] = useState(1);
  const { data, isPending, isError } = useQuery({
    queryKey: ["product-reviews", productId, filter, page],
    queryFn: () =>
      apiRaw<Res>(`/products/${productId}/reviews`, { anonymous: true, query: { ...filter, page, limit: 10 } }),
    placeholderData: keepPreviousData,
  });
  const pick = (f: Filter) => {
    setFilter(f);
    setPage(1);
  };

  const summary = data?.summary;
  const avg = Number(summary?.rating_avg ?? 0);
  const count = summary?.rating_count ?? 0;

  return (
    <section id="danh-gia" className="scroll-mt-32 rounded-xl bg-card p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-medium">Đánh giá sản phẩm</h2>

      {isPending ? (
        <div className="h-32 animate-pulse rounded-lg bg-muted" />
      ) : isError || !summary ? (
        <p className="text-sm text-muted-foreground">Không tải được đánh giá.</p>
      ) : count === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
          <MessageSquareText className="size-8 text-primary/40" />
          Chưa có đánh giá nào. Người mua có thể đánh giá sau khi đơn hàng hoàn tất.
        </div>
      ) : (
        <>
          <div className="grid gap-6 rounded-xl bg-surface-low p-5 sm:grid-cols-[10rem_1fr]">
            <div className="flex flex-col items-center justify-center gap-1 text-center">
              <p className="text-4xl font-semibold text-primary">
                {formatRating(avg)}
                <span className="text-base font-normal text-muted-foreground">/5</span>
              </p>
              <RatingStars value={avg} size="size-4" />
              <p className="text-xs text-muted-foreground">{count} đánh giá</p>
            </div>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((r) => {
                const n = summary.breakdown[String(r) as keyof ReviewSummary["breakdown"]] ?? 0;
                return (
                  <div key={r} className="flex items-center gap-2 text-xs">
                    <span className="w-10 text-muted-foreground">{r} sao</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-background">
                      <div className="h-full rounded-full bg-amber-500" style={{ width: `${count ? (n / count) * 100 : 0}%` }} />
                    </div>
                    <span className="w-8 text-right text-muted-foreground">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Chip on={!filter.rating && !filter.has_images} onClick={() => pick({})}>
              Tất cả ({count})
            </Chip>
            {[5, 4, 3, 2, 1].map((r) => (
              <Chip key={r} on={filter.rating === r} onClick={() => pick({ rating: r })}>
                {r} sao ({summary.breakdown[String(r) as keyof ReviewSummary["breakdown"]] ?? 0})
              </Chip>
            ))}
            <Chip on={filter.has_images === "true"} onClick={() => pick({ has_images: "true" })}>
              Có hình ảnh ({summary.with_images})
            </Chip>
          </div>

          <ul className="mt-2 divide-y divide-border/60">
            {data.data.length === 0 && (
              <li className="py-8 text-center text-sm text-muted-foreground">Không có đánh giá phù hợp.</li>
            )}
            {data.data.map((r) => (
              <li key={r.id_review} className="flex gap-3 py-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground uppercase">
                  {r.reviewer.charAt(0)}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-sm font-medium">{r.reviewer}</p>
                  <RatingStars value={r.rating} />
                  <p className="text-xs text-muted-foreground">
                    {formatDate(r.created_at)} · Phân loại: {r.color}, {r.size}
                  </p>
                  {r.comment && <p className="text-sm leading-relaxed whitespace-pre-line">{r.comment}</p>}
                  {r.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {r.images.map((src, i) => (
                        <a
                          key={src}
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          className="relative size-20 overflow-hidden rounded-lg bg-surface-low"
                          aria-label={`Xem ảnh ${i + 1} của đánh giá`}
                        >
                          <Image src={src} alt="" fill sizes="80px" className="object-cover transition-transform hover:scale-105" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {data.meta.total_pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 text-sm">
              <button
                type="button"
                onClick={() => setPage((p) => p - 1)}
                disabled={page <= 1}
                className="flex size-9 items-center justify-center rounded-lg hover:bg-muted disabled:opacity-40"
                aria-label="Trang trước"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span>
                Trang {page}/{data.meta.total_pages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= data.meta.total_pages}
                className="flex size-9 items-center justify-center rounded-lg hover:bg-muted disabled:opacity-40"
                aria-label="Trang sau"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-xs transition-colors",
        on ? "border-primary bg-brand-soft font-semibold text-primary" : "hover:border-primary/60",
      )}
    >
      {children}
    </button>
  );
}
