"use client";

// Chọn loại mặt hàng cấp cuối (sản phẩm chỉ gắn vào loại không có loại con), từ cây GET /categories
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CategoryNode } from "@/lib/api/catalog-types";
import { api } from "@/lib/api/client";

type Leaf = { id: number; label: string };

function leaves(nodes: CategoryNode[], path: string[] = []): Leaf[] {
  return nodes.flatMap((n) =>
    n.children.length === 0
      ? [{ id: n.id_category, label: [...path, n.category_name].join(" › ") }]
      : leaves(n.children, [...path, n.category_name]),
  );
}

export function CategoryPicker({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  invalid?: boolean;
}) {
  const { data, isPending } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<CategoryNode[]>("/categories", { anonymous: true }),
    staleTime: 5 * 60_000,
  });
  const options = useMemo(() => leaves(data ?? []), [data]);

  return (
    <select
      id={id}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
      aria-invalid={invalid}
      disabled={isPending}
      className="h-10 w-full rounded-lg bg-surface-low px-3 text-sm outline-none focus:ring-1 focus:ring-ring aria-invalid:ring-1 aria-invalid:ring-destructive"
    >
      <option value="">{isPending ? "Đang tải..." : "Chọn loại mặt hàng"}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
