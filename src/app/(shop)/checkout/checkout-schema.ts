// Quy tắc form người nhận, khớp createOrderSchema của backend
import { z } from "zod";

export const receiverSchema = z.object({
  receiver_name: z.string().trim().min(2, "Tên người nhận tối thiểu 2 ký tự").max(100, "Tối đa 100 ký tự"),
  receiver_phone: z
    .string()
    .transform((v) => v.replace(/[\s.-]/g, "").replace(/^\+84/, "0"))
    .pipe(z.string().regex(/^0\d{9,10}$/, "Số điện thoại gồm 10–11 số, bắt đầu bằng 0")),
  shipping_address: z.string().trim().min(10, "Địa chỉ tối thiểu 10 ký tự").max(500, "Tối đa 500 ký tự"),
  note: z.string().trim().max(500, "Tối đa 500 ký tự"),
  payment_method: z.enum(["COD", "VNPAY"]),
});

export type ReceiverInput = z.input<typeof receiverSchema>;
export type ReceiverValues = z.output<typeof receiverSchema>;
