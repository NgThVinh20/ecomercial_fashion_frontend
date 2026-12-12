import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Cột ảnh bên trái trang đăng nhập / đăng ký. Chưa có ảnh: khối màu đất nung thay thế.
export function AuthVisual({
  image,
  badge,
  children,
  className,
}: {
  image: string | null;
  badge: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative flex flex-col overflow-hidden rounded-xl bg-surface-low shadow-sm", className)}>
      <div className="relative h-72 w-full overflow-hidden sm:h-96 lg:h-[460px]">
        {image ? (
          <Image src={image} alt="" fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover object-top" />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,#ffdbd0_0%,transparent_55%),radial-gradient(ellipse_at_80%_70%,#e7bea9_0%,transparent_50%),linear-gradient(160deg,#f3edea_0%,#b35c41_120%)]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-low via-surface-low/10 to-transparent" />
        <div className="absolute top-5 left-5 flex items-center gap-2 rounded-full bg-background/85 px-4 py-1.5 text-[11px] font-semibold tracking-wider uppercase shadow-sm backdrop-blur">
          <span className="size-1.5 rounded-full bg-primary" />
          {badge}
        </div>
      </div>
      {children && <div className="flex flex-1 flex-col justify-end gap-5 p-6 lg:p-8">{children}</div>}
    </div>
  );
}

// Ô đặc điểm nhỏ (chỉ ghi chức năng có thật của hệ thống)
export function FeatureTile({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted p-3 text-center">
      <Icon className="size-5 text-primary" />
      <span className="text-[11px] font-semibold">{title}</span>
      <span className="text-[11px] text-muted-foreground">{text}</span>
    </div>
  );
}

// Nhãn nhỏ phía trên tiêu đề form
export function Eyebrow({ icon: Icon, children }: { icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/60 px-3 py-1 text-[11px] font-semibold tracking-wide text-secondary-foreground">
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </p>
  );
}
