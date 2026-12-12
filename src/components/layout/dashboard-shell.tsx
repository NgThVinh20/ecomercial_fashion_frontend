"use client";

// Khung trang cho Kênh người bán và Trang quản trị (theo Stitch): thanh bên chia nhóm + thanh trên.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { ExternalLink } from "lucide-react";
import { ADMIN_NAV } from "@/components/admin/admin-nav";
import { SELLER_NAV } from "@/components/seller/seller-nav";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { UserMenu } from "./user-menu";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { title: string; items: NavItem[] };

// Icon là component nên không truyền được từ Server Component sang; chọn menu theo khu vực
const SECTIONS = {
  seller: { title: "Kênh người bán", portal: "Seller portal", badge: "Người bán", nav: SELLER_NAV },
  admin: { title: "Trang quản trị", portal: "Admin portal", badge: "Admin", nav: ADMIN_NAV },
};

export function DashboardShell({
  section,
  children,
}: {
  section: keyof typeof SECTIONS;
  children: React.ReactNode;
}) {
  const { title, portal, badge, nav } = SECTIONS[section];
  const pathname = usePathname();
  const all = nav.flatMap((g) => g.items);
  // Mục sáng: đường dẫn khớp dài nhất (vd /seller/products/new không làm sáng /seller/products)
  const activeHref = all
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const link = (item: NavItem, compact = false) => (
    <Link
      key={item.href}
      href={item.href}
      aria-current={item.href === activeHref ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
        item.href === activeHref && "bg-primary font-semibold text-primary-foreground hover:bg-primary hover:text-primary-foreground",
        compact && "gap-2",
      )}
    >
      <item.icon className="size-4" />
      {item.label}
    </Link>
  );

  return (
    <div className="flex min-h-full flex-1">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col bg-sidebar lg:flex">
        <div className="flex items-start justify-between gap-2 px-5 pt-6 pb-4">
          <Link href={nav[0].items[0].href} className="leading-tight">
            <span className="block font-heading text-[15px] font-medium tracking-tight whitespace-nowrap uppercase">
              {BRAND.name} <span className="text-primary">{BRAND.suffix}</span>
            </span>
            <span className="text-[11px] font-medium tracking-[0.2em] text-muted-foreground uppercase">{portal}</span>
          </Link>
          <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-secondary-foreground">
            {badge}
          </span>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
          {nav.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {group.title}
              </p>
              <div className="space-y-0.5">{group.items.map((item) => link(item))}</div>
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <header className="sticky top-0 z-30 bg-background/95 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 lg:px-8">
            <span className="font-heading font-medium lg:hidden">{title}</span>
            <span className="hidden text-sm text-muted-foreground lg:inline">{title}</span>
            <div className="ml-auto flex items-center gap-2">
              <Link
                href="/"
                className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:flex"
              >
                <ExternalLink className="size-4" /> Về trang mua sắm
              </Link>
              <UserMenu />
            </div>
          </div>
          {/* Màn hình nhỏ: menu cuộn ngang thay cho thanh bên */}
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">{all.map((i) => link(i, true))}</nav>
        </header>
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
