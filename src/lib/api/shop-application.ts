// API đăng ký mở shop của khách hàng (CUSTOMER): đăng ký, xem trạng thái hồ sơ, sửa hồ sơ chờ duyệt / bị từ chối
import { api } from "@/lib/api/client";

export type ShopStatus = "PENDING" | "ACTIVE" | "REJECTED" | "LOCKED";

export type ShopApplication = {
  id_shop: number;
  shop_name: string;
  slug: string;
  description: string | null;
  address: string;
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
};

export type ShopApplicationInput = {
  shop_name: string;
  description?: string;
  address: string;
  phone_number: string;
  tax_code: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_name: string;
};

/** 404 SHOP_NOT_FOUND = chưa đăng ký */
export const getShopApplication = () => api<ShopApplication>("/shops/info");

export const registerShop = (input: ShopApplicationInput) =>
  api<ShopApplication>("/shops", { method: "POST", body: input });

/** Sửa hồ sơ (PENDING) hoặc gửi lại hồ sơ bị từ chối (REJECTED → PENDING) */
export const updateShopApplication = (input: Partial<ShopApplicationInput>) =>
  api<ShopApplication>("/shops/info", { method: "PATCH", body: input });
