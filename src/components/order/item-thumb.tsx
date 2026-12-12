import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ảnh nhỏ của một món hàng (giỏ, thanh toán, đơn hàng) */
export function ItemThumb({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  return (
    <span className={cn("relative block size-20 shrink-0 overflow-hidden rounded-lg bg-surface-low", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="80px" className="object-cover" />
      ) : (
        <ImageOff className="absolute inset-0 m-auto size-5 text-muted-foreground" />
      )}
    </span>
  );
}
