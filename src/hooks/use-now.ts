"use client";

import { useEffect, useState } from "react";

/** Thời điểm hiện tại (ms), cập nhật mỗi `intervalMs`. Dùng cho đồng hồ đếm ngược hạn thanh toán. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}
