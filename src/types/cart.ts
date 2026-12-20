import type { PublicProductCard } from "@/types/catalog";

export interface CartItem {
  productId: string;
  quantity: 1;
  addedAt: string;
  product: PublicProductCard | null;
  purchasable: boolean;
  owned: boolean;
  unavailableReason?: "unavailable" | "already_owned";
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotalMinor: number;
  currency: string;
  updatedAt: string | null;
}
