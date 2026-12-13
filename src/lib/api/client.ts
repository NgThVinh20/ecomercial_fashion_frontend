// Hàm gọi API dùng chung phía trình duyệt.
// - Gọi /api/v1/... cùng địa chỉ với frontend (Next.js chuyển tiếp sang backend).
// - Tự gắn access token; gặp 401 thì làm mới token một lần rồi gửi lại.

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export type Paginated<T> = {
  data: T[];
  /** groups: số phần tử mỗi nhóm khi gọi API có tham số group (voucher) */
  meta: { page: number; limit: number; total: number; total_pages: number; groups?: { key: string; count: number }[] };
};

// ---- Access token: chỉ giữ trong bộ nhớ, không lưu localStorage ----
let accessToken: string | null = null;
const listeners = new Set<() => void>();

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
  listeners.forEach((fn) => fn());
}

// AuthProvider đăng ký để biết khi phiên hết hạn (làm mới thất bại)
export function onSessionChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

async function toApiError(res: Response) {
  const body = await res.json().catch(() => null);
  const err = body?.error;
  return new ApiError(
    res.status,
    err?.code ?? "UNKNOWN_ERROR",
    err?.message ?? "Có lỗi xảy ra, vui lòng thử lại",
    err?.details,
  );
}

// ---- Làm mới token ----
// Refresh token xoay vòng nên chỉ dùng được một lần: mọi request cùng lúc phải dùng chung một lần làm mới.
let refreshing: Promise<string | null> | null = null;

async function callRefresh(): Promise<string | null> {
  const res = await fetch("/api/session/refresh", { method: "POST", cache: "no-store" });
  if (!res.ok) return null;
  const { data } = (await res.json()) as { data: { accessToken: string | null } };
  return data.accessToken;
}

async function doRefresh(): Promise<string | null> {
  // Nhiều tab cùng mở: khóa Web Locks để các tab làm mới lần lượt (tab sau dùng cookie mới của tab trước)
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("fm-refresh-token", callRefresh);
  }
  return callRefresh();
}

export function refreshSession(): Promise<string | null> {
  if (!refreshing) {
    refreshing = doRefresh()
      .catch(() => null)
      .then((token) => {
        setAccessToken(token);
        return token;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

// ---- Gọi API ----
type Query = Record<string, string | number | boolean | null | undefined>;

export type ApiOptions = Omit<RequestInit, "body"> & {
  query?: Query;
  /** Object → gửi JSON; FormData → gửi multipart (upload ảnh) */
  body?: unknown;
  /** Không gắn token (API công khai) */
  anonymous?: boolean;
};

function buildUrl(path: string, query?: Query) {
  const url = `/api/v1${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function send(path: string, opts: ApiOptions, token: string | null) {
  const { query, body, anonymous, headers, ...init } = opts;
  const h = new Headers(headers);
  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // trình duyệt tự đặt Content-Type multipart kèm boundary
  } else if (body !== undefined) {
    h.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }
  if (token && !anonymous) h.set("Authorization", `Bearer ${token}`);
  return fetch(buildUrl(path, query), { ...init, headers: h, body: payload, cache: "no-store" });
}

/** Gọi API, trả về nguyên phần thân JSON (vd { data, meta }). Lỗi → ném ApiError. */
export async function apiRaw<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  let res = await send(path, opts, accessToken);

  // Token hết hạn: làm mới một lần rồi gửi lại
  if (res.status === 401 && !opts.anonymous) {
    const token = await refreshSession();
    if (token) res = await send(path, opts, token);
  }

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Gọi API, trả về phần data. */
export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const body = await apiRaw<{ data: T }>(path, opts);
  return body?.data as T;
}

/** Gọi API trả về nội dung nhị phân (vd ảnh CCCD đã giải mã cho quản trị viên). Lỗi → ném ApiError. */
export async function apiBlob(path: string, opts: ApiOptions = {}): Promise<Blob> {
  let res = await send(path, opts, accessToken);
  if (res.status === 401 && !opts.anonymous) {
    const token = await refreshSession();
    if (token) res = await send(path, opts, token);
  }
  if (!res.ok) throw await toApiError(res);
  return res.blob();
}

/** Lấy thông báo lỗi để hiển thị */
export function errorMessage(err: unknown) {
  if (err instanceof ApiError) return err.message;
  return "Không kết nối được máy chủ, vui lòng thử lại";
}
