export interface CheckoutReturnParams {
  orderId: string | null;
  sessionId: string | null;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Normalizes the success/cancel return query string. Both values are only
 * lookups/hints for the server; malformed values are dropped instead of being
 * forwarded to the API.
 */
export function parseCheckoutReturnParams(params: {
  order_id?: string | string[];
  session_id?: string | string[];
}): CheckoutReturnParams {
  const orderValue = firstParam(params.order_id);
  const orderId =
    orderValue !== undefined && /^[a-f\d]{24}$/i.test(orderValue)
      ? orderValue.toLowerCase()
      : null;

  const sessionValue = firstParam(params.session_id);
  const sessionId =
    sessionValue !== undefined && /^cs_[A-Za-z0-9_]+$/.test(sessionValue)
      ? sessionValue
      : null;

  return { orderId, sessionId };
}
