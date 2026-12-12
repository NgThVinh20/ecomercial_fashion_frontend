// Sắp size theo thứ tự quen thuộc (XS < S < M < L < XL...), size số theo giá trị, còn lại theo chữ
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "FREESIZE", "FREE SIZE"];

function sizeRank(s: string) {
  const i = SIZE_ORDER.indexOf(s.trim().toUpperCase());
  if (i >= 0) return i;
  const n = Number(s);
  return Number.isFinite(n) ? 100 + n : 10_000;
}

export const sortSizes = (xs: string[]) =>
  [...xs].sort((a, b) => sizeRank(a) - sizeRank(b) || a.localeCompare(b, "vi"));
