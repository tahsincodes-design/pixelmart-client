/**
 * Single money/date formatting module. All prices are integer minor units with
 * an ISO 4217 currency from the API; no currency symbol is hardcoded here.
 */

function currencyFractionDigits(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
      }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

/**
 * Formats integer minor units as a currency amount followed by its ISO code,
 * e.g. `$24.00 USD`. Falls back to a plain decimal + code for unknown codes.
 */
export function formatMoney(amountMinor: number, currency: string): string {
  const code = currency.trim().toUpperCase();
  const safeMinor = Number.isFinite(amountMinor) ? amountMinor : 0;

  if (!/^[A-Z]{3}$/.test(code)) {
    return `${(safeMinor / 100).toFixed(2)}${code === "" ? "" : ` ${code}`}`;
  }

  try {
    const major = safeMinor / 10 ** currencyFractionDigits(code);
    const formatted = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    }).format(major);
    // Codes without a distinct narrow symbol (e.g. KWD) already render the code.
    const includesCode = new RegExp(`\\b${code}\\b`, "i").test(formatted);
    return includesCode ? formatted : `${formatted} ${code}`;
  } catch {
    return `${(safeMinor / 100).toFixed(2)} ${code}`;
  }
}

/** Formats an ISO date string as `MMM d, yyyy` in UTC; returns "" if invalid. */
export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
