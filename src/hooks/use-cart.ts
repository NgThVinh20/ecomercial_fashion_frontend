"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addCartItem, CART_KEY, getCart } from "@/lib/api/cart";
import { useAuth } from "@/lib/auth/auth-context";

/** Người dùng hiện tại có giỏ hàng không (đã đăng nhập và không phải ADMIN) */
export function useHasCart() {
  const { status, user } = useAuth();
  return status === "authenticated" && !!user && user.role !== "ADMIN";
}

/** Giỏ hàng của người mua (dùng cho số trên biểu tượng giỏ ở header) */
export function useCart() {
  const enabled = useHasCart();
  return useQuery({ queryKey: CART_KEY, queryFn: getCart, enabled });
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id_sku, quantity }: { id_sku: number; quantity: number }) => addCartItem(id_sku, quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: CART_KEY }),
  });
}
