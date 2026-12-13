"use client";

// Danh mục dạng danh sách phẳng có thụt lề theo cấp, dùng cho ô chọn danh mục ở các bộ lọc của quản trị
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { CategoryNode } from "@/lib/api/catalog-types";

function flatten(nodes: CategoryNode[], depth = 0): { value: string; label: string }[] {
  return nodes.flatMap((n) => [
    { value: String(n.id_category), label: `${"   ".repeat(depth)}${depth ? "└ " : ""}${n.category_name}` },
    ...flatten(n.children, depth + 1),
  ]);
}

export function useCategoryOptions() {
  const q = useQuery({
    queryKey: ["public", "categories"],
    queryFn: () => api<CategoryNode[]>("/categories", { anonymous: true }),
    staleTime: 5 * 60_000,
  });
  return q.data ? flatten(q.data) : [];
}
