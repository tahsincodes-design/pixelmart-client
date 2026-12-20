import { Suspense } from "react";
import {
  CheckoutReturnLoading,
  CheckoutReturnStatus,
} from "@/components/checkout/checkout-return-status";

type CheckoutReturnPageProps = {
  searchParams: Promise<{ order_id?: string | string[] }>;
};

async function CheckoutSuccessPageContent({
  searchParams,
}: CheckoutReturnPageProps) {
  const params = await searchParams;
  const value = Array.isArray(params.order_id)
    ? params.order_id[0]
    : params.order_id;
  const orderId =
    value !== undefined && /^[a-f\d]{24}$/i.test(value)
      ? value.toLowerCase()
      : null;

  return <CheckoutReturnStatus mode="success" orderId={orderId} />;
}

export default function CheckoutSuccessPage(props: CheckoutReturnPageProps) {
  return (
    <Suspense fallback={<CheckoutReturnLoading />}>
      <CheckoutSuccessPageContent {...props} />
    </Suspense>
  );
}
