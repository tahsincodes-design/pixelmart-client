import { api } from "@/lib/api/client";
import type { Cart } from "@/types/cart";

export function getCart(options: { signal?: AbortSignal } = {}): Promise<Cart> {
  return api.get<Cart>("/cart", {
    authenticated: true,
    signal: options.signal,
  });
}

export function addCartProduct(productId: string): Promise<Cart> {
  return api.put<Cart>(`/cart/items/${encodeURIComponent(productId)}`, {
    authenticated: true,
    body: { quantity: 1 },
  });
}

export function removeCartProduct(productId: string): Promise<Cart> {
  return api.delete<Cart>(`/cart/items/${encodeURIComponent(productId)}`, {
    authenticated: true,
  });
}

export function clearCart(): Promise<Cart> {
  return api.delete<Cart>("/cart", { authenticated: true });
}
