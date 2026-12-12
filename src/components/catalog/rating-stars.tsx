import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

// Hiển thị số sao (làm tròn đến nửa sao)
export function RatingStars({ value, className, size = "size-3.5" }: { value: number; className?: string; size?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = rounded >= i ? "full" : rounded >= i - 0.5 ? "half" : "none";
        return (
          <span key={i} className={cn("relative inline-block", size)}>
            <Star className={cn("absolute inset-0 text-amber-500/30", size)} />
            {fill !== "none" && (
              <span className={cn("absolute inset-0 overflow-hidden", fill === "half" && "w-1/2")}>
                <Star className={cn("fill-amber-500 text-amber-500", size)} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
