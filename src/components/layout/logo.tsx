import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

// Logo hình (chữ TLU và móc áo), file ở public/images/logo.png
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} aria-label={`${BRAND.full} — Trang chủ`} className={cn("inline-flex shrink-0 items-center", className)}>
      <Image src="/images/logo.png" alt={BRAND.full} width={180} height={148} priority className="h-12 w-auto" />
    </Link>
  );
}
