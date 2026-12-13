"use client";

// Khung một biểu đồ: tiêu đề, bộ chọn khoảng thời gian/gom nhóm, trạng thái đang tải và rỗng
import { cn } from "@/lib/utils";
import type { StatsGroup, StatsParams } from "@/lib/api/stats";

export function ChartCard({
  title,
  description,
  actions,
  loading,
  empty,
  className,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  loading?: boolean;
  empty?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-xl bg-card p-5 shadow-sm", className)}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-medium">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {loading ? (
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      ) : empty ? (
        <p className="flex h-64 items-center justify-center text-sm text-muted-foreground">Chưa có dữ liệu trong khoảng thời gian này.</p>
      ) : (
        children
      )}
    </section>
  );
}

const DAYS: StatsParams["days"][] = [7, 14, 30, 60, 90];

function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-surface-low p-0.5 text-xs">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2.5 py-1 font-medium transition-colors",
            o.value === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Chọn số ngày gần nhất và gom theo ngày/tuần */
export function RangePicker({ days, group, onChange }: { days: number; group: StatsGroup; onChange: (p: { days: 7 | 14 | 30 | 60 | 90; group: StatsGroup }) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Seg
        label="Khoảng thời gian"
        value={days}
        options={DAYS.map((d) => ({ value: d as number, label: `${d} ngày` }))}
        onChange={(d) => onChange({ days: d as 7 | 14 | 30 | 60 | 90, group })}
      />
      <Seg
        label="Gom theo"
        value={group}
        options={[
          { value: "day", label: "Ngày" },
          { value: "week", label: "Tuần" },
        ]}
        onChange={(g) => onChange({ days: days as 7 | 14 | 30 | 60 | 90, group: g })}
      />
    </div>
  );
}

/** Nhãn và màu trạng thái đơn (dùng cho biểu đồ tỷ lệ) */
export const ORDER_STATUS_CHART: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", color: "#e7bea9" },
  PENDING: { label: "Chờ xác nhận", color: "#d9a441" },
  CONFIRMED: { label: "Chờ giao", color: "#775746" },
  SHIPPING: { label: "Đang giao", color: "#4f7cac" },
  DELIVERED: { label: "Đã giao", color: "#6a9a7b" },
  COMPLETED: { label: "Hoàn tất", color: "#94452c" },
  CANCELLED: { label: "Đã hủy", color: "#a8a29e" },
  RETURNED: { label: "Hoàn trả", color: "#c0392b" },
};
