"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Gợi ý từ khóa (chỉ là liên kết tìm kiếm)
const SUGGESTIONS = ["Áo sơ mi", "Váy", "Quần ống suông", "Áo khoác"];

export function SearchBox({ className, suggestions = false }: { className?: string; suggestions?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  // Tìm sản phẩm hoặc tìm shop (không đọc đường dẫn hiện tại: hook usePathname ở header phải nằm trong Suspense)
  const [target, setTarget] = useState<"products" | "shops">("products");
  const go = (keyword: string, to = target) =>
    router.push(keyword ? `/${to}?q=${encodeURIComponent(keyword)}` : `/${to}`);

  return (
    <div className={className}>
      <form
        role="search"
        className="flex items-center rounded-lg bg-surface-low p-1.5 transition-shadow focus-within:ring-1 focus-within:ring-border"
        onSubmit={(e) => {
          e.preventDefault();
          go(q.trim());
        }}
      >
        <Search className="ml-2 size-5 shrink-0 text-muted-foreground" />
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value as "products" | "shops")}
          aria-label="Tìm theo"
          className="ml-1 h-9 shrink-0 cursor-pointer rounded-md bg-transparent pr-1 pl-2 text-sm font-medium text-primary outline-none hover:bg-muted"
        >
          <option value="products">Sản phẩm</option>
          <option value="shops">Shop</option>
        </select>
        <span className="h-5 w-px shrink-0 bg-border" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={target === "shops" ? "Tìm tên shop..." : "Tìm áo sơ mi, váy, quần..."}
          aria-label={target === "shops" ? "Tìm shop" : "Tìm sản phẩm"}
          className="w-full min-w-0 bg-transparent px-3 py-1.5 text-sm outline-none placeholder:text-muted-foreground/70"
        />
        <Button type="submit" className="h-9 shrink-0 px-5">
          Tìm kiếm
        </Button>
      </form>
      {suggestions && (
        <div className={cn("mt-1.5 flex items-center gap-4 overflow-hidden pl-2 text-xs whitespace-nowrap")}>
          <span className="text-[11px] text-muted-foreground">Gợi ý:</span>
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => go(s, "products")} className="text-muted-foreground hover:text-primary">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
