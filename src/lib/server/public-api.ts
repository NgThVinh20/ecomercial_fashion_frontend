import "server-only";
import { notFound } from "next/navigation";
import { backendUrl } from "./backend";

// Gọi API công khai của backend từ Server Component (trang chủ, danh sách, chi tiết sản phẩm, trang shop).
// Không cache: dữ liệu như tồn kho, lượt bán thay đổi liên tục; trang đặt trong <Suspense> để hiện khung trước.

type Query = Record<string, string | number | undefined | null>;

function withQuery(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  }
  const qs = params.toString();
  return backendUrl(qs ? `${path}?${qs}` : path);
}

export class PublicApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Trả nguyên thân JSON. 404 → trang "không tìm thấy" của Next.js */
export async function getPublic<T>(path: string, query?: Query): Promise<T> {
  const res = await fetch(withQuery(path, query), { cache: "no-store" });
  if (res.status === 404) notFound();
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new PublicApiError(res.status, body?.error?.code ?? "BACKEND_ERROR", body?.error?.message ?? "Lỗi máy chủ");
  }
  return res.json() as Promise<T>;
}

/** Như getPublic nhưng lỗi (vd tham số lọc sai, backend tắt) trả null thay vì làm hỏng cả trang */
export async function tryGetPublic<T>(path: string, query?: Query): Promise<T | null> {
  try {
    const res = await fetch(withQuery(path, query), { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
