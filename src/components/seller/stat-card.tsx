import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ô số liệu (Stitch "Việc cần xử lý" / số dư) */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  href?: string;
  accent?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{label}</p>
        {Icon && <Icon className={cn("size-4", accent ? "text-primary" : "text-muted-foreground")} />}
      </div>
      <p className={cn("mt-2 font-heading text-3xl font-medium tabular-nums", accent && "text-primary")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );
  const cls = cn(
    "block rounded-xl bg-card p-4 shadow-sm",
    accent && "ring-1 ring-primary/30",
    href && "transition-shadow hover:shadow-md",
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
