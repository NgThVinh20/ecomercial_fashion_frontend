import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Ô nhập có nhãn, gợi ý và thông báo lỗi (dùng với react-hook-form)
export function FormField({
  id,
  label,
  error,
  hint,
  aside,
  required,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  /** Nội dung bên phải nhãn (vd link "Quên mật khẩu?") */
  aside?: React.ReactNode;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold">
          {label}
          {required && <span className="text-destructive"> *</span>}
        </Label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
