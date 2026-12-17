"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Hiện dần khi cuộn tới (IntersectionObserver, chỉ chạy một lần). Style nằm ở globals.css (.fx-reveal).
// Đổi thẳng thuộc tính data-visible trên DOM thay vì dùng state: không cần render lại component.
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => {
      el.dataset.visible = "true";
    };
    if (typeof IntersectionObserver === "undefined") return show();
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          show();
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} data-visible="false" className={`fx-reveal ${className}`} style={{ "--fx-delay": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}
