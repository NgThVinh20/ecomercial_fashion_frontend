// Khóa truy vấn TanStack Query của Kênh người bán (dùng chung để làm mới dữ liệu sau khi sửa)
export const SK = {
  shop: ["seller", "shop"] as const,
  products: ["seller", "products"] as const,
  product: (id: number) => ["seller", "products", id] as const,
  categories: ["seller", "shop-categories"] as const,
  orders: ["seller", "orders"] as const,
  order: (id: number) => ["seller", "orders", "detail", id] as const,
  vouchers: ["seller", "vouchers"] as const,
  wallet: ["seller", "wallet"] as const,
};
