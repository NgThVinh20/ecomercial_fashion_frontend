import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

// Tên sàn dạng chữ lớn (đặt phía trên nội dung trang đăng nhập / đăng ký)
export function SiteTitle({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "text-center font-heading text-3xl font-medium tracking-tight uppercase sm:text-4xl",
        className,
      )}
    >
      {BRAND.name} <span className="text-primary">{BRAND.suffix}</span>
    </p>
  );
}
