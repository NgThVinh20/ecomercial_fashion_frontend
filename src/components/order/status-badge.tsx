import { cn } from "@/lib/utils";
import { TONE_CLASS, type Tone } from "@/lib/order-status";

export function StatusBadge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONE_CLASS[tone], className)}>
      {children}
    </span>
  );
}
