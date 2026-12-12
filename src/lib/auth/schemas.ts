// Quy tắc kiểm tra form, khớp với Zod của backend (src/modules/auth/auth.schema.ts)
import { z } from "zod";

const email = z.string().trim().toLowerCase().min(1, "Vui lòng nhập email").email("Email không hợp lệ");
const password = z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(72, "Mật khẩu tối đa 72 ký tự");
const otp = z.string().regex(/^\d{6}$/, "Mã OTP gồm 6 chữ số");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  remember: z.boolean(),
});

// Ô số điện thoại có sẵn tiền tố +84: nhập 9 số sau +84 (hoặc 10 số bắt đầu bằng 0)
export const phoneLocal = z
  .string()
  .transform((v) => v.replace(/[\s.-]/g, ""))
  .pipe(z.string().regex(/^0?\d{9}$/, "Số điện thoại gồm 9 số sau +84 (hoặc 10 số bắt đầu bằng 0)"));

/** Chuyển số người dùng nhập về dạng backend nhận: +84xxxxxxxxx */
export function toE164(local: string) {
  const digits = local.replace(/\D/g, "");
  return `+84${digits.slice(-9)}`;
}

export const registerSchema = z
  .object({
    fullname: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(100, "Họ tên tối đa 100 ký tự"),
    phone_number: phoneLocal,
    email,
    password,
    confirm_password: z.string().min(1, "Vui lòng nhập lại mật khẩu"),
    agree: z.boolean().refine((v) => v, "Vui lòng đồng ý với điều khoản để tiếp tục"),
  })
  .refine((v) => v.password === v.confirm_password, {
    path: ["confirm_password"],
    message: "Mật khẩu nhập lại không khớp",
  });

export const verifySchema = z.object({ email, otp });

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({
    email,
    otp,
    new_password: password,
    confirm_password: z.string().min(1, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((v) => v.new_password === v.confirm_password, {
    path: ["confirm_password"],
    message: "Mật khẩu nhập lại không khớp",
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterInputValues = z.input<typeof registerSchema>;
export type RegisterValues = z.output<typeof registerSchema>;
export type VerifyValues = z.infer<typeof verifySchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
