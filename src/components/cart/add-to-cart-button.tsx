"use client";

import { useState } from "react";
import Link from "next/link";
import { LoaderCircle, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useAuthSession } from "@/components/providers/auth-provider";
import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { getLoginHref } from "@/lib/auth/redirect";

type AddToCartButtonProps = {
  productId: string;
  productTitle: string;
  className?: string;
};

export function AddToCartButton({
  productId,
  productTitle,
  className,
}: AddToCartButtonProps) {
  const { session, isLoading } = useAuthSession();
  const { addProduct } = useCart();
  const [adding, setAdding] = useState(false);
  const role = session?.user.role ?? null;
  const buyIntent = `/cart?buy=${encodeURIComponent(productId)}`;

  if (role === "admin" || role === "seller") return null;

  if (isLoading) {
    return (
      <Button
        type="button"
        disabled
        aria-busy="true"
        className={className}
      >
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin motion-reduce:animate-none"
        />
        Checking account…
      </Button>
    );
  }

  if (role === null) {
    return (
      <Button asChild variant="outline" className={className}>
        <Link href={getLoginHref(buyIntent)}>
          <ShoppingCart aria-hidden="true" className="size-4" />
          Add to cart
        </Link>
      </Button>
    );
  }

  async function handleAdd() {
    if (adding) return;
    setAdding(true);
    try {
      await addProduct(productId);
      toast.success(`${productTitle} added to your cart.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "The product couldn’t be added.",
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={adding}
      onClick={() => void handleAdd()}
      aria-label={`Add ${productTitle} to cart`}
      className={className}
    >
      {adding ? (
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin motion-reduce:animate-none"
        />
      ) : (
        <ShoppingCart aria-hidden="true" className="size-4" />
      )}
      {adding ? "Adding…" : "Add to cart"}
    </Button>
  );
}
