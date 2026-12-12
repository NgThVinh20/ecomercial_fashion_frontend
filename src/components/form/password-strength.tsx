// Thanh đo độ mạnh mật khẩu: chỉ để gợi ý, backend chỉ bắt buộc tối thiểu 8 ký tự.
import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const RULES = [
  { label: "Ít nhất 8 ký tự", test: (v: string) => v.length >= 8 },
  { label: "Có chữ hoa và số", test: (v: string) => /[A-Z]/.test(v) && /\d/.test(v) },
  { label: "Có ký tự đặc biệt", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];
const LEVELS = ["Chưa nhập", "Yếu", "Trung bình", "Mạnh"];
const COLORS = ["bg-border", "bg-destructive", "bg-amber-500", "bg-emerald-600"];

export function PasswordStrength({ value, checklist = false }: { value: string; checklist?: boolean }) {
  const passed = RULES.filter((r) => r.test(value)).length;
  const level = value ? Math.max(1, passed) : 0;

  return (
    <div className={cn("grid gap-2", checklist && "rounded-lg bg-surface-low p-4")}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold tracking-wide uppercase">Độ mạnh mật khẩu</span>
        <span className="text-muted-foreground">{LEVELS[level]}</span>
      </div>
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3].map((i) => (
          <div key={i} className={cn("h-1 flex-1 rounded-full", i <= level ? COLORS[level] : "bg-border")} />
        ))}
      </div>
      {checklist && (
        <ul className="mt-1 grid gap-1.5 text-xs">
          {RULES.map((r) => {
            const ok = r.test(value);
            return (
              <li key={r.label} className={cn("flex items-center gap-2", ok ? "text-foreground" : "text-muted-foreground")}>
                {ok ? <Check className="size-3.5 text-emerald-600" /> : <Circle className="size-3.5" />}
                {r.label}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
