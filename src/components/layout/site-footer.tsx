import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { Logo } from "./logo";

const COLUMNS = [
  {
    title: "Mua sắm",
    links: [
      { href: "/products", label: "Tất cả sản phẩm" },
      { href: "/products?sort=newest", label: "Hàng mới về" },
      { href: "/products?sort=best_selling", label: "Bán chạy" },
      { href: "/orders", label: "Đơn mua của tôi" },
    ],
  },
  {
    title: "Bán hàng",
    links: [
      { href: "/open-shop", label: "Đăng ký mở shop" },
      { href: "/seller", label: "Kênh người bán" },
    ],
  },
  {
    title: "Tài khoản",
    links: [
      { href: "/login", label: "Đăng nhập" },
      { href: "/register", label: "Đăng ký" },
      { href: "/account", label: "Tài khoản của tôi" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-surface-low">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:px-12">
        <div className="space-y-3">
          <Logo />
          <p className="text-sm text-muted-foreground">
            Sàn thời trang nhiều người bán: mỗi shop tự quản lý sản phẩm, đơn hàng và doanh thu. Thanh toán khi nhận
            hàng hoặc qua VNPay.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="space-y-3">
            <p className="text-sm font-semibold">{col.title}</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-muted-foreground lg:px-12">
          © 2026 {BRAND.full}. Đồ án thực tập tốt nghiệp — Trường Đại học Thăng Long.
        </p>
      </div>
    </footer>
  );
}
