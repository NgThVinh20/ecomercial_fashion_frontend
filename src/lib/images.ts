// Quy tắc ảnh tải lên, khớp middleware upload của backend
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Trả về câu lỗi nếu ảnh không hợp lệ, null nếu hợp lệ */
export function checkImage(file: File) {
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name}: chỉ nhận ảnh JPEG, PNG hoặc WebP`;
  if (file.size > MAX_IMAGE_BYTES) return `${file.name}: ảnh tối đa 5 MB`;
  return null;
}
