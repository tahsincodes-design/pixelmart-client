import { Suspense } from "react";
import {
  CheckoutReturnLoading,
  CheckoutReturnStatus,
} from "@/components/checkout/checkout-return-status";
import { parseCheckoutReturnParams } from "@/lib/checkout/return-params";
import { sellerSubscriptionReturnPath } from "@/lib/checkout/seller-subscription-return";
import { redirect } from "next/navigation";

type CheckoutReturnPageProps = {
  searchParams: Promise<{
    order_id?: string | string[];
    session_id?: string | string[];
    seller_subscription?: string | string[];
  }>;
};

async function CheckoutSuccessPageContent({
  searchParams,
}: CheckoutReturnPageProps) {
  const params = await searchParams;
  const { orderId, sessionId } = parseCheckoutReturnParams(params);
  if (params.seller_subscription === "1" || (Array.isArray(params.seller_subscription) && params.seller_subscription[0] === "1")) redirect(sellerSubscriptionReturnPath({ outcome: "returned", sessionId }));

  return (
    <CheckoutReturnStatus
      mode="success"
      orderId={orderId}
      sessionId={sessionId}
    />
  );
}

export default function CheckoutSuccessPage(props: CheckoutReturnPageProps) {
  return (
    <Suspense fallback={<CheckoutReturnLoading />}>
      <CheckoutSuccessPageContent {...props} />
    </Suspense>
  );
}
