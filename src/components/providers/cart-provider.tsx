"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuthSession } from "@/components/providers/auth-provider";
import {
  addCartProduct,
  clearCart as clearCartRequest,
  getCart,
  removeCartProduct,
} from "@/lib/api/cart";
import { ApiError } from "@/lib/api/errors";
import type { Cart } from "@/types/cart";

type CartContextValue = {
  cart: Cart | null;
  isLoading: boolean;
  error: ApiError | null;
  refreshCart: () => Promise<Cart>;
  addProduct: (productId: string) => Promise<Cart>;
  removeProduct: (productId: string) => Promise<Cart>;
  clearProducts: () => Promise<Cart>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { session, isLoading: authLoading } = useAuthSession();
  const [storedCart, setStoredCart] = useState<Cart | null>(null);
  const [cartOwnerId, setCartOwnerId] = useState<string | null>(null);
  const [requestLoading, setRequestLoading] = useState(false);
  const [storedError, setStoredError] = useState<ApiError | null>(null);
  const [errorOwnerId, setErrorOwnerId] = useState<string | null>(null);
  const mutationVersion = useRef(0);
  const mutationQueue = useRef<Promise<void>>(Promise.resolve());
  const user = session?.user ?? null;
  const canShop = user !== null && (user.role === "buyer" || user.role === "seller");
  const cart = canShop && cartOwnerId === user.id ? storedCart : null;
  const error = canShop && errorOwnerId === user.id ? storedError : null;
  const isLoading =
    authLoading ||
    (canShop &&
      (requestLoading ||
        (cartOwnerId !== user.id && errorOwnerId !== user.id)));

  const refreshCart = useCallback(async () => {
    const ownerId = user?.id;
    if (!canShop || ownerId === undefined) {
      throw new ApiError({
        status: 401,
        code: "UNAUTHENTICATED",
        message: "Sign in to view your cart.",
      });
    }
    const versionAtStart = mutationVersion.current;
    try {
      const current = await Promise.resolve().then(() => {
        setRequestLoading(true);
        return getCart();
      });
      if (mutationVersion.current === versionAtStart) {
        setCartOwnerId(ownerId);
        setStoredCart(current);
        setErrorOwnerId(ownerId);
        setStoredError(null);
      }
      return current;
    } catch (caught) {
      const apiError =
        caught instanceof ApiError
          ? caught
          : new ApiError({
              status: null,
              code: "NETWORK_ERROR",
              message: "We couldn’t load your cart. Check your connection and try again.",
              cause: caught,
            });
      if (mutationVersion.current === versionAtStart) {
        setErrorOwnerId(ownerId);
        setStoredError(apiError);
      }
      throw apiError;
    } finally {
      if (mutationVersion.current === versionAtStart) setRequestLoading(false);
    }
  }, [canShop, user?.id]);

  const enqueueMutation = useCallback(
    (operation: () => Promise<Cart>) => {
      const queued = mutationQueue.current.then(async () => {
        const ownerId = user?.id;
        if (!canShop || ownerId === undefined) {
          throw new ApiError({
            status: 401,
            code: "UNAUTHENTICATED",
            message: "Sign in to update your cart.",
          });
        }
        mutationVersion.current += 1;
        setRequestLoading(true);
        try {
          const updated = await operation();
          setCartOwnerId(ownerId);
          setStoredCart(updated);
          setErrorOwnerId(ownerId);
          setStoredError(null);
          return updated;
        } catch (caught) {
          const apiError =
            caught instanceof ApiError
              ? caught
              : new ApiError({
                  status: null,
                  code: "NETWORK_ERROR",
                  message: "We couldn’t update your cart. Try again.",
                  cause: caught,
                });
          setErrorOwnerId(ownerId);
          setStoredError(apiError);
          throw apiError;
        } finally {
          setRequestLoading(false);
        }
      });
      mutationQueue.current = queued.then(
        () => undefined,
        () => undefined,
      );
      return queued;
    },
    [canShop, user?.id],
  );

  const addProduct = useCallback(
    (productId: string) => enqueueMutation(() => addCartProduct(productId)),
    [enqueueMutation],
  );
  const removeProduct = useCallback(
    (productId: string) => enqueueMutation(() => removeCartProduct(productId)),
    [enqueueMutation],
  );
  const clearProducts = useCallback(
    () => enqueueMutation(clearCartRequest),
    [enqueueMutation],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!canShop) return;
    void refreshCart().catch(() => undefined);
  }, [authLoading, canShop, refreshCart, user?.id]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      isLoading,
      error,
      refreshCart,
      addProduct,
      removeProduct,
      clearProducts,
    }),
    [addProduct, cart, clearProducts, error, isLoading, refreshCart, removeProduct],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (context === null) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
