"use client";

import { useEffect, useState } from "react";

const NEW_DAYS = 7;

/**
 * Nhãn "Mới": sản phẩm đăng trong 7 ngày gần đây.
 * Tính ở trình duyệt (sau khi trang hiện) để không đọc giờ hiện tại lúc Next.js dựng sẵn trang (Date.now() sẽ báo lỗi prerender).
 */
export function NewBadge({ createdAt }: { createdAt: string }) {
  const [isNew, setIsNew] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- phải đọc giờ sau khi mount, không đọc được lúc prerender
    setIsNew(Date.now() - new Date(createdAt).getTime() < NEW_DAYS * 86_400_000);
  }, [createdAt]);
  if (!isNew) return null;
  return (
    <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground uppercase">
      Mới
    </span>
  );
}
