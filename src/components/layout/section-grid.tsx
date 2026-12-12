import Link from "next/link";
import type { NavGroup } from "./dashboard-shell";

// Lối tắt tới các mục (trang Tổng quan tạm thời của người bán / admin)
export function SectionGrid({ groups }: { groups: NavGroup[] }) {
  const items = groups.slice(1).flatMap((g) => g.items);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex items-center gap-3 rounded-xl bg-card p-5 shadow-sm transition-colors hover:bg-surface-low"
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-primary">
            <item.icon className="size-5" />
          </span>
          <span className="font-medium">{item.label}</span>
        </Link>
      ))}
    </div>
  );
}
