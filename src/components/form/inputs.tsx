"use client";

// Ô nhập kiểu Stitch: nền kem nhạt, không viền, cao 48px, icon bên trái.
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const FILLED_INPUT =
  "h-12 rounded-lg border-transparent bg-surface-low px-4 text-sm placeholder:text-muted-foreground/70 focus-visible:bg-muted focus-visible:border-ring/40 md:text-sm";

type InputProps = React.ComponentProps<typeof Input> & { icon?: LucideIcon };

export function IconInput({ icon: Icon, className, ...props }: InputProps) {
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
      )}
      <Input className={cn(FILLED_INPUT, Icon && "pl-11", className)} {...props} />
    </div>
  );
}

export function PasswordInput({ icon: Icon, className, ...props }: InputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      {Icon && (
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
      )}
      <Input
        type={visible ? "text" : "password"}
        className={cn(FILLED_INPUT, "pr-11", Icon && "pl-11", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
      >
        {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}
