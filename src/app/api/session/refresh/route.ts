// POST /api/session/refresh: đổi refresh token (trong cookie) lấy access token mới.
// Backend xoay vòng refresh token: mỗi lần làm mới trả cặp token mới, token cũ hết hiệu lực.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/server/backend";
import { backendUnavailable, forwardError } from "@/lib/server/proxy-error";
import { REFRESH_COOKIE, REMEMBER_COOKIE, setRefreshCookie } from "@/lib/server/session-cookie";

type TokenPair = { accessToken: string; refreshToken: string };

export async function POST() {
  const jar = await cookies();
  const token = jar.get(REFRESH_COOKIE)?.value;
  const remember = jar.get(REMEMBER_COOKIE)?.value === "1";
  // Chưa đăng nhập: trả 200 với token rỗng (không phải lỗi, tránh báo lỗi đỏ trong console mỗi lần mở trang)
  if (!token) return NextResponse.json({ data: { accessToken: null } });

  let res: Response;
  try {
    res = await fetch(backendUrl("/auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: token }),
      cache: "no-store",
    });
  } catch {
    return backendUnavailable();
  }
  // Không xóa cookie khi thất bại: có thể tab khác vừa làm mới và đã ghi cookie mới,
  // xóa ở đây sẽ đăng xuất luôn tab kia. Cookie hỏng tự hết hạn hoặc bị thay khi đăng nhập lại.
  if (!res.ok) return forwardError(res);

  const { data } = (await res.json()) as { data: TokenPair };
  const out = NextResponse.json({ data: { accessToken: data.accessToken } });
  setRefreshCookie(out, data.refreshToken, remember); // giữ nguyên lựa chọn "ghi nhớ" lúc đăng nhập
  return out;
}
