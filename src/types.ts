/**
 * Shared contracts for the payments demo.
 *
 * Keeping these in one place means every payment method and the cashier speak
 * the same language: they all take amounts and hand back a `ChargeResult` that
 * the UI can render uniformly — which is exactly what makes polymorphism useful.
 */

/** The currencies our toy checkout understands. */
export type Currency = "USD" | "EUR" | "GBP";

/** One row in a shopping cart. */
export interface LineItem {
  name: string;
  price: number; // unit price
  qty: number;
}

/**
 * The uniform result of charging *any* payment method.
 *
 * Because every method returns this same shape, the UI can loop over a mixed
 * list of payment methods and render each result without knowing (or caring)
 * which concrete class produced it.
 */
export interface ChargeResult {
  method: string; // human label, e.g. "Credit card"
  icon: string; // emoji badge, overridden per method
  subtotal: number; // what the customer is paying for
  fee: number; // processing fee this method charges
  total: number; // subtotal + fee
  currency: Currency;
  auth: string; // method-specific authorization descriptor
}

/** The symbol we print in front of an amount for a given currency. */
export const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
};

/** Format a number as money, e.g. `$12.30`. */
export function money(amount: number, currency: Currency): string {
  return `${CURRENCY_SYMBOL[currency]}${amount.toFixed(2)}`;
}
