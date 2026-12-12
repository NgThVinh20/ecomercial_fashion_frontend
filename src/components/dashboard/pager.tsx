"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Phân trang bằng nút (danh sách trong bảng điều khiển, giữ trạng thái trên trang) */
export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-4 text-sm">
      <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Trang trước">
        <ChevronLeft className="size-4" />
      </Button>
      <span className="tabular-nums">
        Trang {page}/{totalPages}
      </span>
      <Button variant="ghost" size="icon" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Trang sau">
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
