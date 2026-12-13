"use client";

// Thanh bộ lọc nhiều ô dùng chung cho các danh sách của quản trị: ô chữ, ô chọn, ngày, tháng.
// Ô chữ áp dụng khi bấm Enter hoặc nút Lọc; ô chọn, ngày và tháng áp dụng ngay khi đổi.
import { useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FilterValues = Record<string, string>;

export type FilterField = { key: string; label: string; className?: string } & (
  | { type: "text"; placeholder?: string }
  | { type: "select"; options: { value: string; label: string }[] }
  | { type: "date" | "month" }
);

const BOX = "h-10 w-full rounded-lg bg-surface-low px-3 text-sm outline-none focus:ring-1 focus:ring-ring";

export function FilterBar({
  fields,
  values,
  onApply,
  className,
}: {
  fields: FilterField[];
  /** Giá trị đang áp dụng; key không có nghĩa là chưa lọc */
  values: FilterValues;
  onApply: (values: FilterValues) => void;
  className?: string;
}) {
  const [draft, setDraft] = useState<FilterValues>(values);
  const active = fields.filter((f) => values[f.key]).length;

  const clean = (v: FilterValues) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== ""));
  const apply = (v: FilterValues) => onApply(clean(v));
  const change = (f: FilterField, value: string) => {
    const next = { ...draft, [f.key]: value };
    setDraft(next);
    if (f.type !== "text") apply(next);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(draft);
      }}
      className={cn("mb-4 rounded-xl bg-card p-4 shadow-sm", className)}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((f) => (
          <label key={f.key} className={cn("grid gap-1 text-xs font-semibold text-muted-foreground", f.className)}>
            {f.label}
            {f.type === "select" ? (
              <select value={draft[f.key] ?? ""} onChange={(e) => change(f, e.target.value)} className={BOX}>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={f.type}
                value={draft[f.key] ?? ""}
                placeholder={f.type === "text" ? f.placeholder : undefined}
                onChange={(e) => change(f, e.target.value)}
                className={cn(BOX, "font-normal text-foreground")}
              />
            )}
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm">
          <Search className="size-4" /> Lọc
        </Button>
        {active > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setDraft({});
              onApply({});
            }}
          >
            <RotateCcw className="size-4" /> Xóa {active} bộ lọc
          </Button>
        )}
      </div>
    </form>
  );
}

/** Ô chọn "tất cả" + danh sách, tiện dựng options */
export const withAll = (label: string, options: { value: string; label: string }[]) => [{ value: "", label }, ...options];
