"use client";

// Thanh lọc dùng chung cho các danh sách trong Kênh người bán / Trang quản trị:
// hàng tab trạng thái bên trái, ô tìm kiếm bên phải (bấm Enter mới tìm).
import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tab<T> = { value?: T; label: string; count?: number };

export function ListToolbar<T extends string>({
  tabs,
  value,
  onChange,
  search,
  searchPlaceholder = "Tìm kiếm",
  onSearch,
  children,
}: {
  tabs: Tab<T>[];
  value?: T;
  onChange: (value?: T) => void;
  /** Từ khóa đang áp dụng (để đặt lại ô nhập khi xóa lọc từ nơi khác) */
  search?: string;
  searchPlaceholder?: string;
  onSearch?: (q: string) => void;
  /** Ô lọc thêm, hiện cạnh ô tìm kiếm */
  children?: React.ReactNode;
}) {
  const [text, setText] = useState(search ?? "");

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <nav className="flex flex-wrap gap-1 rounded-xl bg-card p-1 shadow-sm" aria-label="Bộ lọc trạng thái">
        {tabs.map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={t.value === value}
            onClick={() => onChange(t.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm",
              t.value === value ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && <span className="ml-1 tabular-nums opacity-80">({t.count})</span>}
          </button>
        ))}
      </nav>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {children}
        {onSearch && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearch(text.trim());
            }}
            className="flex w-full items-center gap-2 rounded-lg bg-card px-3 shadow-sm sm:w-72"
          >
            <Search className="size-4 text-muted-foreground" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </form>
        )}
      </div>
    </div>
  );
}

/** Dòng trạng thái trong bảng: đang tải, lỗi, hoặc chưa có dữ liệu */
export function TableState({ colSpan, isPending, isError, empty, onRetry }: {
  colSpan: number;
  isPending: boolean;
  isError: boolean;
  empty: string;
  onRetry: () => void;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className={isPending ? "p-6" : "p-10 text-center"}>
        {isPending ? (
          <div className="h-32 animate-pulse rounded-lg bg-muted" />
        ) : isError ? (
          <button type="button" onClick={onRetry} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Không tải được dữ liệu. Thử lại
          </button>
        ) : (
          <span className="text-muted-foreground">{empty}</span>
        )}
      </td>
    </tr>
  );
}
