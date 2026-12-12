import { Suspense } from "react";
import Link from "next/link";
import { Store } from "lucide-react";
import { CartLink } from "./cart-link";
import { Logo } from "./logo";
import { MainNav } from "./main-nav";
import { SearchBox } from "./search-box";
import { UserMenu } from "./user-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/95 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 pt-4 pb-3 lg:px-12">
        <Logo className="shrink-0" />
        <SearchBox suggestions className="hidden max-w-2xl flex-1 md:block" />
        <div className="flex shrink-0 items-center gap-1">
          <CartLink />
          <UserMenu />
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchBox />
      </div>
      <div className="border-t border-border/60 bg-card/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 lg:px-12">
          {/* MainNav đọc URL hiện tại → đặt trong Suspense */}
          <Suspense fallback={<div className="h-12" />}>
            <MainNav />
          </Suspense>
          <Link
            href="/open-shop"
            className="hidden shrink-0 items-center gap-1.5 text-xs font-semibold text-primary hover:underline sm:flex"
          >
            <Store className="size-4" /> Bán hàng cùng chúng tôi
          </Link>
        </div>
      </div>
    </header>
  );
}
