// Quy tắc form đăng ký shop, khớp registerShopSchema của backend
import { z } from "zod";
import { PROVINCES } from "@/lib/provinces";

export const shopApplicationSchema = z.object({
  shop_name: z.string().trim().min(2, "Tên shop tối thiểu 2 ký tự").max(100, "Tối đa 100 ký tự"),
  description: z.string().trim().max(2000, "Tối đa 2000 ký tự"),
  address: z.string().trim().min(5, "Địa chỉ tối thiểu 5 ký tự").max(255, "Tối đa 255 ký tự"),
  province: z.string().refine((v) => (PROVINCES as readonly string[]).includes(v), "Vui lòng chọn tỉnh/thành của shop"),
  phone_number: z
    .string()
    .transform((v) => v.replace(/[\s.-]/g, "").replace(/^\+84/, "0"))
    .pipe(z.string().regex(/^0\d{9,10}$/, "Số điện thoại gồm 10–11 số, bắt đầu bằng 0")),
  tax_code: z
    .string()
    .trim()
    .regex(/^\d{10}(-\d{3})?$/, "Mã số thuế gồm 10 số, hoặc 10 số kèm -3 số mã chi nhánh"),
  bank_name: z.string().trim().min(2, "Vui lòng nhập tên ngân hàng").max(100),
  bank_account_number: z.string().trim().regex(/^\d{6,20}$/, "Số tài khoản gồm 6–20 chữ số"),
  bank_account_name: z.string().trim().min(2, "Vui lòng nhập tên chủ tài khoản").max(100),
  // CCCD: bắt buộc khi đăng ký lần đầu (form kiểm tra, vì khi sửa hồ sơ có thể để trống nếu không đổi)
  cccd_number: z.string().trim().regex(/^(\d{12})?$/, "Số CCCD gồm đúng 12 chữ số"),
});

export type ShopApplicationForm = z.input<typeof shopApplicationSchema>;
export type ShopApplicationValues = z.output<typeof shopApplicationSchema>;
