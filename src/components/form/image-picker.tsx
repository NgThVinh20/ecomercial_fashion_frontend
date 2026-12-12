"use client";

// Chọn nhiều ảnh, xem trước, xóa từng ảnh (đánh giá, sản phẩm...)
import { useEffect, useMemo, useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { checkImage, IMAGE_TYPES } from "@/lib/images";

export function ImagePicker({
  files,
  onChange,
  max,
  label = "Thêm ảnh",
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max: number;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const ok: File[] = [];
    for (const f of Array.from(list)) {
      const err = checkImage(f);
      if (err) toast.error(err);
      else ok.push(f);
    }
    const next = [...files, ...ok];
    if (next.length > max) toast.error(`Tối đa ${max} ảnh`);
    onChange(next.slice(0, max));
    if (input.current) input.current.value = "";
  };

  return (
    <div className="flex flex-wrap gap-2">
      {urls.map((u, i) => (
        <span key={u} className="relative size-20 overflow-hidden rounded-lg bg-surface-low">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước từ blob: */}
          <img src={u} alt={`Ảnh ${i + 1}`} className="size-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(files.filter((_, j) => j !== i))}
            className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-white"
            aria-label={`Bỏ ảnh ${i + 1}`}
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      {files.length < max && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground hover:border-primary hover:text-primary"
        >
          <ImagePlus className="size-5" />
          {label}
          <span>
            {files.length}/{max}
          </span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={(e) => add(e.target.files)}
      />
    </div>
  );
}
