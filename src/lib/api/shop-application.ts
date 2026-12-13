// API đăng ký mở shop của khách hàng (CUSTOMER): đăng ký, xem trạng thái hồ sơ, sửa hồ sơ chờ duyệt / bị từ chối
import { api } from "@/lib/api/client";

export type ShopStatus = "PENDING" | "ACTIVE" | "REJECTED" | "LOCKED";

export type ShopApplication = {
  id_shop: number;
  shop_name: string;
  slug: string;
  description: string | null;
  address: string;
  province: string | null;
  phone_number: string;
  tax_code: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  status: ShopStatus;
  reject_reason: string | null;
  lock_reason: string | null;
  created_at: string;
  updated_at: string;
  /** CCCD chủ shop: chỉ có số đã che (********1234), số đầy đủ và ảnh chỉ quản trị viên xem được */
  identity?: ShopIdentitySummary;
};

export type ShopIdentitySummary = { submitted: boolean; cccd_masked: string | null; updated_at: string | null };

export type ShopApplicationInput = {
  shop_name: string;
  description?: string;
  address: string;
  province: string;
  phone_number: string;
  tax_code: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
  cccd_number?: string;
};

/** Ảnh CCCD hai mặt, gửi kèm dạng multipart (backend mã hóa trước khi lưu) */
export type CccdFiles = { cccd_front?: File; cccd_back?: File };

function toFormData(input: Partial<ShopApplicationInput>, files: CccdFiles) {
  const form = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) form.append(key, String(value));
  }
  if (files.cccd_front) form.append("cccd_front", files.cccd_front);
  if (files.cccd_back) form.append("cccd_back", files.cccd_back);
  return form;
}

/** 404 SHOP_NOT_FOUND = chưa đăng ký */
export const getShopApplication = () => api<ShopApplication>("/shops/info");

export const registerShop = (input: ShopApplicationInput, files: CccdFiles) =>
  api<ShopApplication>("/shops", { method: "POST", body: toFormData(input, files) });

/** Sửa hồ sơ (PENDING) hoặc gửi lại hồ sơ bị từ chối (REJECTED → PENDING) */
export const updateShopApplication = (input: Partial<ShopApplicationInput>, files: CccdFiles = {}) =>
  api<ShopApplication>("/shops/info", {
    method: "PATCH",
    body: files.cccd_front || files.cccd_back ? toFormData(input, files) : input,
  });
