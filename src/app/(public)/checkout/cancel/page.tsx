import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  CheckoutReturnLoading,
  CheckoutReturnStatus,
} from "@/components/checkout/checkout-return-status";
import { sellerSubscriptionReturnPath } from "@/lib/checkout/seller-subscription-return";

type CheckoutReturnPageProps = {
  searchParams: Promise<{ order_id?: string | string[]; seller_subscription?: string | string[] }>;
};

async function CheckoutCancelPageContent({
  searchParams,
}: CheckoutReturnPageProps) {
  const params = await searchParams;
  if (params.seller_subscription === "1" || (Array.isArray(params.seller_subscription) && params.seller_subscription[0] === "1")) redirect(sellerSubscriptionReturnPath({ outcome: "cancelled" }));
  const value = Array.isArray(params.order_id)
    ? params.order_id[0]
    : params.order_id;
  const orderId =
    value !== undefined && /^[a-f\d]{24}$/i.test(value)
      ? value.toLowerCase()
      : null;

  return <CheckoutReturnStatus mode="cancel" orderId={orderId} />;
}

export default function CheckoutCancelPage(props: CheckoutReturnPageProps) {
  return (
    <Suspense fallback={<CheckoutReturnLoading />}>
      <CheckoutCancelPageContent {...props} />
    </Suspense>
  );
}
