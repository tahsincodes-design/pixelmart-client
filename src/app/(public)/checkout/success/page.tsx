import { Suspense } from "react";
import {
  CheckoutReturnLoading,
  CheckoutReturnStatus,
} from "@/components/checkout/checkout-return-status";
import { parseCheckoutReturnParams } from "@/lib/checkout/return-params";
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
  if (params.seller_subscription === "1" || (Array.isArray(params.seller_subscription) && params.seller_subscription[0] === "1")) redirect("/dashboard/seller/subscription?checkout=returned");
  const { orderId, sessionId } = parseCheckoutReturnParams(params);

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
