// Khóa truy vấn TanStack Query của Trang quản trị (dùng chung để làm mới dữ liệu sau khi sửa)
export const AK = {
  shops: ["admin", "shops"] as const,
  shop: (id: number) => ["admin", "shops", id] as const,
  categories: ["admin", "categories"] as const,
  products: ["admin", "products"] as const,
  orders: ["admin", "orders"] as const,
  order: (id: number) => ["admin", "orders", "detail", id] as const,
  vouchers: ["admin", "vouchers"] as const,
  withdrawals: ["admin", "withdrawals"] as const,
  withdrawal: (id: number) => ["admin", "withdrawals", id] as const,
  reviews: ["admin", "reviews"] as const,
};
