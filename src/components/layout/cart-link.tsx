"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/hooks/use-cart";

// Biểu tượng giỏ hàng trên header, kèm tổng số lượng khi đã đăng nhập
export function CartLink() {
  const { data } = useCart();
  const count = data?.total_quantity ?? 0;
  return (
    <Link
      href="/cart"
      className="relative flex items-center gap-2 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
      aria-label={count > 0 ? `Giỏ hàng (${count} sản phẩm)` : "Giỏ hàng"}
    >
      <span className="relative">
        <ShoppingBag className="size-5" />
        {count > 0 && (
          <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </span>
      <span className="hidden text-xs font-semibold text-foreground xl:inline">Giỏ hàng</span>
    </Link>
  );
}
