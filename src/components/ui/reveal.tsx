"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Hiện dần khi cuộn tới (IntersectionObserver, chỉ chạy một lần). Style nằm ở globals.css (.fx-reveal).
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} data-visible={visible} className={`fx-reveal ${className}`} style={{ "--fx-delay": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}
