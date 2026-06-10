import type { PaymentMethod } from "./PaymentMethod";
import type { ChargeResult, Currency, LineItem } from "./types";

/**
 * OVERLOAD — compile-time (ad-hoc) polymorphism.
 *
 * Overloading means one method NAME accepts several different argument shapes.
 * A `Cashier` can be asked to charge in three ways:
 *
 *   cashier.charge(50)                       // a bare amount
 *   cashier.charge(50, "EUR")                // an amount in a currency
 *   cashier.charge([{ name, price, qty }])   // a cart of line items
 *
 * Honest caveat about TypeScript: unlike Java or C++, TS does NOT generate
 * separate methods at runtime. There is exactly ONE implementation body. What
 * you write are OVERLOAD SIGNATURES — the type-checker uses them at COMPILE time
 * to (a) allow only the valid call shapes and (b) pick the right return type for
 * each. The single implementation then inspects its arguments and branches.
 *
 * Contrast with override (see PaymentMethod): override is resolved at runtime by
 * the object's real type; overload is resolved at compile time by the arguments'
 * shapes. Both let "one name" do different things — different mechanism, though.
 *
 * Note how the two concepts compose: each overload branch ultimately delegates
 * to `this.method.charge(...)`, which is itself polymorphic via override.
 */
export class Cashier {
  constructor(private readonly method: PaymentMethod) {}

  // ---- Overload signatures (compile-time only; no bodies) ----
  charge(amount: number): ChargeResult;
  charge(amount: number, currency: Currency): ChargeResult;
  charge(items: LineItem[]): ChargeResult;

  // ---- The single implementation that satisfies all three ----
  charge(arg: number | LineItem[], currency: Currency = "USD"): ChargeResult {
    // Inspect the argument shape to decide which call this was.
    const subtotal = Array.isArray(arg)
      ? arg.reduce((sum, item) => sum + item.price * item.qty, 0)
      : arg;

    // Delegate to the payment method — this part is override-polymorphic.
    return this.method.charge(round(subtotal), currency);
  }

  /** Which overload shape matched a given call — used by the UI to narrate. */
  static signatureFor(arg: number | LineItem[], currency?: Currency): string {
    if (Array.isArray(arg)) return "charge(items: LineItem[])";
    if (currency !== undefined) return "charge(amount: number, currency: Currency)";
    return "charge(amount: number)";
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
