/**
 * Paid designs are modelled end to end (price on the design, price paid on the
 * acquisition, a payment reference), but checkout stays off until a provider
 * is configured. Until then every design is free and sellers can't set a price.
 *
 * To switch on later: set PAYMENTS_PROVIDER (e.g. "razorpay") plus that
 * provider's keys, implement createCheckout() for it, and record the provider's
 * payment id on DesignAcquisition.paymentRef from its webhook.
 */
export const PAYMENTS_ENABLED = Boolean(process.env.PAYMENTS_PROVIDER);

export function formatPrice(cents: number, currency = "INR"): string {
  if (cents <= 0) return "Free";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(cents / 100);
}
