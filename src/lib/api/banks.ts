import { api } from "./client";

export type Bank = {
  code: string;
  /** Tên lưu vào hồ sơ shop và hiển thị ở các nơi khác (rút tiền, email) */
  short_name: string;
  name: string;
  /** null khi dùng danh sách dự phòng của máy chủ */
  logo: string | null;
};

export const listBanks = () => api<Bank[]>("/banks", { anonymous: true });
