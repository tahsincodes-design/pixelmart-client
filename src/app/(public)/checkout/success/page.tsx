import { Suspense } from "react";
import {
  CheckoutReturnLoading,
  CheckoutReturnStatus,
} from "@/components/checkout/checkout-return-status";
import { parseCheckoutReturnParams } from "@/lib/checkout/return-params";

type CheckoutReturnPageProps = {
  searchParams: Promise<{
    order_id?: string | string[];
    session_id?: string | string[];
  }>;
};

async function CheckoutSuccessPageContent({
  searchParams,
}: CheckoutReturnPageProps) {
  const params = await searchParams;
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
