import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Thẻ ở giữa trang (OTP, quên mật khẩu, đặt lại mật khẩu) theo Stitch
export function CenteredCard({
  icon: Icon,
  step,
  title,
  description,
  children,
  footer,
  accent = false,
  className,
}: {
  icon?: LucideIcon;
  step?: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Vạch màu đất nung phía trên thẻ */
  accent?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("w-full max-w-xl overflow-hidden rounded-xl bg-card shadow-sm", className)}>
      {accent && <div className="h-1 bg-gradient-to-r from-brand-soft via-primary to-primary" />}
      <div className="space-y-6 px-6 py-10 sm:px-12">
        <div className="flex flex-col items-center gap-4 text-center">
          {Icon && (
            <div className="flex size-16 items-center justify-center rounded-full bg-muted text-primary">
              <Icon className="size-7" />
            </div>
          )}
          {step && (
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-1 text-xs font-medium tracking-wide uppercase">
              <span className="size-1.5 rounded-full bg-primary" /> {step}
            </span>
          )}
          <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">{title}</h1>
          {description && <div className="text-sm text-muted-foreground">{description}</div>}
        </div>
        {children}
      </div>
      {footer && <div className="bg-surface-low px-6 py-5 text-center text-sm sm:px-12">{footer}</div>}
    </div>
  );
}
