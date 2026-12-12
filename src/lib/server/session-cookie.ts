import "server-only";
import type { NextResponse } from "next/server";

// Refresh token nằm trong cookie httpOnly: JavaScript trên trang không đọc được (chống đánh cắp qua XSS).
// Cookie chỉ gửi kèm các request tới /api/session (đăng nhập, làm mới, đăng xuất), không gửi kèm request khác.
export const REFRESH_COOKIE = "fm_rt";
// "Ghi nhớ đăng nhập": 1 = cookie sống 7 ngày; không có = cookie phiên (đóng trình duyệt là mất)
export const REMEMBER_COOKIE = "fm_remember";
const SESSION_PATH = "/api/session";
const MAX_AGE = 7 * 24 * 60 * 60; // 7 ngày, bằng hạn refresh token của backend

export function setRefreshCookie(res: NextResponse, token: string, remember: boolean) {
  const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: SESSION_PATH,
    ...(remember ? { maxAge: MAX_AGE } : {}),
  };
  res.cookies.set(REFRESH_COOKIE, token, base);
  if (remember) res.cookies.set(REMEMBER_COOKIE, "1", base);
  else res.cookies.set(REMEMBER_COOKIE, "", { ...base, maxAge: 0 });
}

export function clearRefreshCookie(res: NextResponse) {
  res.cookies.set(REFRESH_COOKIE, "", { httpOnly: true, path: SESSION_PATH, maxAge: 0 });
  res.cookies.set(REMEMBER_COOKIE, "", { httpOnly: true, path: SESSION_PATH, maxAge: 0 });
}
