import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { BRAND } from "@/lib/brand";

// Khung trang đăng nhập / đăng ký / OTP / quên mật khẩu (theo Stitch): thanh trên tối giản + chân trang một dòng
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-12">
          <Logo />
          <Link
            href="/"
            className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" /> Quay lại cửa hàng
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">{children}</main>
      <footer className="border-t border-border/60 px-6 py-4 text-center text-xs text-muted-foreground">
        © 2026 {BRAND.full}. Đồ án thực tập tốt nghiệp — Trường Đại học Thăng Long.
      </footer>
    </div>
  );
}
