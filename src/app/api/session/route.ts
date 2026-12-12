// POST /api/session: đăng nhập. DELETE /api/session: đăng xuất.
// Route handler của Next.js đứng giữa trình duyệt và backend để giữ refresh token trong cookie httpOnly.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/server/backend";
import { backendUnavailable, forwardError } from "@/lib/server/proxy-error";
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from "@/lib/server/session-cookie";

type TokenPair = { accessToken: string; refreshToken: string };

export async function POST(request: Request) {
  const input = (await request.json().catch(() => ({}))) as {
    email?: unknown;
    password?: unknown;
    remember?: unknown;
  };
  // Chỉ gửi email, mật khẩu sang backend; "remember" là lựa chọn của frontend
  const body = JSON.stringify({ email: input.email, password: input.password });

  let res: Response;
  try {
    res = await fetch(backendUrl("/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
    });
  } catch {
    return backendUnavailable();
  }
  if (!res.ok) return forwardError(res);

  const { data } = (await res.json()) as { data: TokenPair };
  // Trình duyệt chỉ nhận access token; refresh token nằm trong cookie httpOnly
  const out = NextResponse.json({ data: { accessToken: data.accessToken } });
  setRefreshCookie(out, data.refreshToken, input.remember !== false);
  return out;
}

export async function DELETE() {
  const token = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (token) {
    // Xóa refresh token trên Redis của backend; lỗi mạng vẫn xóa cookie ở trình duyệt
    await fetch(backendUrl("/auth/logout"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: token }),
      cache: "no-store",
    }).catch(() => undefined);
  }
  const out = new NextResponse(null, { status: 204 });
  clearRefreshCookie(out);
  return out;
}
