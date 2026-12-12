// Tên sàn và ảnh dùng ở trang đăng nhập / đăng ký.
export const BRAND = { name: "Fashion Market", suffix: "TLU", full: "Fashion Market TLU" };

// Ảnh dọc 3:4 đặt trong thư mục public/images. Chưa có ảnh thì để null: hiện khối màu thay thế.
export const AUTH_IMAGES: { login: string | null; register: string | null } = {
  login: "/images/image-login.jpg", // vd "/images/auth-login.webp"
  register: "/images/image-login.jpg", // vd "/images/auth-register.webp"
};
