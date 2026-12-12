import "server-only";
import { NextResponse } from "next/server";

// Trả nguyên lỗi của backend về trình duyệt (giữ mã HTTP và { error: { code, message } })
export async function forwardError(res: Response) {
  const body = await res.json().catch(() => ({
    error: { code: "BACKEND_ERROR", message: "Máy chủ đang gặp sự cố, vui lòng thử lại" },
  }));
  return NextResponse.json(body, { status: res.status });
}

export function backendUnavailable() {
  return NextResponse.json(
    { error: { code: "BACKEND_UNAVAILABLE", message: "Không kết nối được máy chủ, vui lòng thử lại" } },
    { status: 503 },
  );
}
