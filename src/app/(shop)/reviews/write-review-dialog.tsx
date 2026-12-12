"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { ImagePicker } from "@/components/form/image-picker";
import { ItemThumb } from "@/components/order/item-thumb";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api/client";
import { createReview, MAX_REVIEW_IMAGES, type PendingReviewItem } from "@/lib/api/reviews";
import { cn } from "@/lib/utils";

const MAX_COMMENT = 1000;
const RATING_TEXT = ["", "Rất tệ", "Tệ", "Bình thường", "Tốt", "Tuyệt vời"];

// Đánh giá gửi đi không sửa được (theo quy tắc nghiệp vụ), nên nhắc người mua trước khi gửi
export function WriteReviewDialog({ item, onClose }: { item: PendingReviewItem; onClose: () => void }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const send = useMutation({
    mutationFn: () => createReview({ id_sub_order_item: item.id_sub_order_item, rating, comment, images }),
    onSuccess: () => {
      toast.success("Cảm ơn bạn đã đánh giá!");
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["product-reviews", item.id_product] });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const shown = hover || rating;

  return (
    <Dialog open onOpenChange={(o) => !o && !send.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Đánh giá sản phẩm</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <ItemThumb src={item.image_url} alt={item.product_name} className="size-14" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-medium">{item.product_name}</p>
            <p className="text-xs text-muted-foreground">
              Phân loại: {item.color}, {item.size}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Số sao" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} sao`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                className="p-0.5"
              >
                <Star className={cn("size-8", n <= shown ? "fill-amber-500 text-amber-500" : "text-amber-500/30")} />
              </button>
            ))}
            <span className="ml-2 text-sm font-medium text-amber-700">{RATING_TEXT[shown]}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="review-comment" className="text-xs font-semibold">
            Nhận xét (không bắt buộc)
          </label>
          <Textarea
            id="review-comment"
            rows={4}
            maxLength={MAX_COMMENT}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chất liệu, kích cỡ, màu sắc có đúng mô tả không?"
          />
          <p className="text-right text-xs text-muted-foreground">
            {comment.length}/{MAX_COMMENT}
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold">Ảnh thực tế (tối đa {MAX_REVIEW_IMAGES} ảnh, mỗi ảnh ≤ 5 MB)</p>
          <ImagePicker files={images} onChange={setImages} max={MAX_REVIEW_IMAGES} />
        </div>

        <p className="text-xs text-muted-foreground">Đánh giá đã gửi không chỉnh sửa được.</p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={send.isPending}>
            Để sau
          </Button>
          <Button onClick={() => send.mutate()} disabled={send.isPending}>
            {send.isPending && <Loader2 className="size-4 animate-spin" />} Gửi đánh giá
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
