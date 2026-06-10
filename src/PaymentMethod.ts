import type { ChargeResult, Currency } from "./types";

/**
 * OVERRIDE — runtime (subtype) polymorphism.
 *
 * `PaymentMethod` is an abstract base class. It can't be instantiated on its
 * own; it exists to define a CONTRACT that every concrete payment method must
 * fulfil:
 *
 *   - `icon`      — the badge to show in the UI
 *   - `feeFor()`  — how this method computes its processing fee
 *   - `authorize()` — how this method proves the payment is good
 *
 * The interesting part is `charge()`. It is written ONCE here and inherited by
 * every subclass unchanged — yet it behaves differently for a credit card than
 * for a crypto wallet. Why? Because the methods it calls (`feeFor`, `authorize`,
 * and the `icon`/`label`) are resolved at RUNTIME against the real object, not
 * the `PaymentMethod` type of the variable holding it. That late binding is the
 * essence of override-based polymorphism (the "template method" pattern):
 * shared skeleton, overridable steps.
 *
 * So this works, and prints three different fees/auths even though the call
 * site is identical:
 *
 *   const methods: PaymentMethod[] = [new CreditCard(...), new CryptoWallet(...)];
 *   for (const m of methods) console.log(m.charge(50)); // one call, many behaviors
 */
export abstract class PaymentMethod {
  constructor(protected readonly label: string) {}

  /** Each subclass OVERRIDES this with its own badge. */
  abstract readonly icon: string;

  /** Each subclass OVERRIDES the fee math — this is where behavior diverges. */
  abstract feeFor(amount: number): number;

  /** Each subclass OVERRIDES how it authorizes, returning its own token shape. */
  abstract authorize(amount: number): string;

  /**
   * Inherited by every subclass and NEVER overridden. Its behavior still varies
   * by runtime type because the steps it delegates to (`feeFor`, `authorize`)
   * are dispatched to the actual subclass.
   */
  charge(amount: number, currency: Currency = "USD"): ChargeResult {
    const fee = this.feeFor(amount);
    return {
      method: this.label,
      icon: this.icon,
      subtotal: amount,
      fee,
      total: amount + fee,
      currency,
      auth: this.authorize(amount),
    };
  }

  /** Shared helper — also benefits from the overridden `icon`/`label`. */
  describe(): string {
    return `${this.icon} ${this.label}`;
  }
}
