import { api, ApiError, setAccessToken } from "./client";

export type Role = "CUSTOMER" | "SELLER" | "ADMIN";

export type User = {
  id_user: number;
  fullname: string;
  email: string;
  email_verified: boolean;
  phone_number: string | null;
  role: Role;
  status: string;
  created_at: string;
};

export type RegisterInput = {
  fullname: string;
  email: string;
  password: string;
  phone_number: string;
};

export type OtpInfo = { message: string; expires_in?: number; retry_after?: number };

export function register(input: RegisterInput) {
  return api<{ user: User; verification: OtpInfo }>("/auth/register", {
    method: "POST",
    body: input,
    anonymous: true,
  });
}

export function sendEmailOtp(email: string) {
  return api<OtpInfo>("/auth/email/send-otp", { method: "POST", body: { email }, anonymous: true });
}

export function verifyEmail(email: string, otp: string) {
  return api<{ email_verified: true }>("/auth/email/verify", {
    method: "POST",
    body: { email, otp },
    anonymous: true,
  });
}

export function forgotPassword(email: string) {
  return api<OtpInfo>("/auth/password/forgot", { method: "POST", body: { email }, anonymous: true });
}

export function resetPassword(email: string, otp: string, new_password: string) {
  return api<{ message: string }>("/auth/password/reset", {
    method: "POST",
    body: { email, otp, new_password },
    anonymous: true,
  });
}

export function getMe() {
  return api<User>("/auth/me");
}

// Đăng nhập / đăng xuất đi qua route handler /api/session (giữ refresh token trong cookie httpOnly)
export async function loginSession(email: string, password: string, remember = true) {
  const res = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, remember }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.error?.code ?? "UNKNOWN_ERROR",
      body?.error?.message ?? "Đăng nhập thất bại, vui lòng thử lại",
    );
  }
  setAccessToken(body.data.accessToken);
}

export async function logoutSession() {
  await fetch("/api/session", { method: "DELETE" }).catch(() => undefined);
  setAccessToken(null);
}
