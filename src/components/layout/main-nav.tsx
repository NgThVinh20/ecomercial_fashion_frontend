"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

// Thanh menu dưới header (danh mục thật sẽ thêm ở nhánh feature/catalog)
const LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/products?sort=newest", label: "Hàng mới về" },
  { href: "/products?sort=best_selling", label: "Bán chạy" },
  { href: "/products", label: "Tất cả sản phẩm" },
  { href: "/shops", label: "Cửa hàng" },
];

export function MainNav() {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.toString() ? `${pathname}?${params.toString()}` : pathname;

  return (
    <nav className="flex items-center gap-1 overflow-x-auto py-1.5">
      {LINKS.map((l) => {
        const active = current === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-primary",
              active && "bg-secondary/60 font-semibold text-primary",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
