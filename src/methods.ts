import { PaymentMethod } from "./PaymentMethod";

/**
 * Three concrete payment methods — OVERRIDE in action.
 *
 * Each one `extends PaymentMethod` and overrides exactly the pieces that differ:
 * the `icon`, the fee formula, and the authorization token. None of them touch
 * `charge()` — they inherit it as-is. That's the payoff of the design: add the
 * unique bits, reuse the shared workflow.
 */

/** Card payments: percentage + fixed fee, classic "2.9% + 30¢". */
export class CreditCard extends PaymentMethod {
  readonly icon = "💳";

  constructor(private readonly last4: string) {
    super("Credit card");
  }

  // OVERRIDE: 2.9% + $0.30 — the standard card processing fee.
  feeFor(amount: number): number {
    return round(amount * 0.029 + 0.3);
  }

  // OVERRIDE: cards authorize against a masked PAN.
  authorize(_amount: number): string {
    return `•••• •••• •••• ${this.last4}`;
  }
}

/** PayPal: slightly higher percentage, identified by account email. */
export class PayPalAccount extends PaymentMethod {
  readonly icon = "🅿️";

  constructor(private readonly email: string) {
    super("PayPal");
  }

  // OVERRIDE: 3.49% + $0.49 — PayPal's headline rate.
  feeFor(amount: number): number {
    return round(amount * 0.0349 + 0.49);
  }

  // OVERRIDE: PayPal returns a PAYID token derived from the account.
  authorize(_amount: number): string {
    const handle = this.email.split("@")[0].toUpperCase().slice(0, 8);
    return `PAYID-${handle}`;
  }
}

/** Crypto: a flat network/gas fee regardless of amount; settles in tokens. */
export class CryptoWallet extends PaymentMethod {
  readonly icon = "🪙";

  // 1 token = $2,000 in this toy example; gas is a flat $1.20.
  private static readonly TOKEN_PRICE = 2000;
  private static readonly GAS_FEE = 1.2;

  constructor(private readonly chain: "ETH" | "SOL") {
    super(`Crypto (${chain})`);
  }

  // OVERRIDE: a FLAT gas fee — notice the amount doesn't matter here.
  feeFor(_amount: number): number {
    return CryptoWallet.GAS_FEE;
  }

  // OVERRIDE: crypto shows the converted token amount + a pseudo tx hash.
  authorize(amount: number): string {
    const tokens = (amount / CryptoWallet.TOKEN_PRICE).toFixed(4);
    const hash = `0x${(amount * 1000).toString(16).padStart(6, "0")}…`;
    return `${tokens} ${this.chain} · tx ${hash}`;
  }
}

/** Round to cents so fee math stays legible and tests stay stable. */
function round(n: number): number {
  return Math.round(n * 100) / 100;
}
