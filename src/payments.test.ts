import { describe, it, expect } from "vitest";
import { PaymentMethod } from "./PaymentMethod";
import { CreditCard, PayPalAccount, CryptoWallet } from "./methods";
import { Cashier } from "./Cashier";
import type { LineItem } from "./types";

describe("OVERRIDE — each method computes charge() differently at runtime", () => {
  it("credit card charges 2.9% + $0.30", () => {
    const r = new CreditCard("4242").charge(100);
    expect(r.fee).toBe(3.2); // 2.90 + 0.30
    expect(r.total).toBe(103.2);
    expect(r.icon).toBe("💳");
    expect(r.auth).toContain("4242");
  });

  it("paypal charges 3.49% + $0.49", () => {
    const r = new PayPalAccount("ada@calc.org").charge(100);
    expect(r.fee).toBe(3.98); // 3.49 + 0.49
    expect(r.total).toBe(103.98);
    expect(r.auth).toBe("PAYID-ADA");
  });

  it("crypto charges a flat gas fee regardless of amount", () => {
    const small = new CryptoWallet("ETH").charge(100);
    const large = new CryptoWallet("ETH").charge(9000);
    expect(small.fee).toBe(1.2);
    expect(large.fee).toBe(1.2); // flat — amount doesn't change the fee
    expect(large.auth).toContain("ETH");
  });

  it("the SAME charge() call yields three DIFFERENT results — that's dispatch", () => {
    const methods: PaymentMethod[] = [
      new CreditCard("4242"),
      new PayPalAccount("ada@calc.org"),
      new CryptoWallet("SOL"),
    ];

    // Identical call site, looped over a base-typed array.
    const fees = methods.map((m) => m.charge(50).fee);

    expect(new Set(fees).size).toBe(3); // all distinct
    expect(new Set(methods.map((m) => m.charge(50).method)).size).toBe(3);
  });
});

describe("OVERLOAD — one method name, three argument shapes", () => {
  const cashier = new Cashier(new CreditCard("4242"));

  it("charge(amount) treats the number as the subtotal", () => {
    const r = cashier.charge(50);
    expect(r.subtotal).toBe(50);
    expect(r.currency).toBe("USD");
  });

  it("charge(amount, currency) passes the currency through", () => {
    const r = cashier.charge(50, "EUR");
    expect(r.subtotal).toBe(50);
    expect(r.currency).toBe("EUR");
  });

  it("charge(items) sums price * qty across the cart", () => {
    const cart: LineItem[] = [
      { name: "Mug", price: 12, qty: 2 }, // 24
      { name: "Sticker", price: 3, qty: 5 }, // 15
    ];
    const r = cashier.charge(cart);
    expect(r.subtotal).toBe(39);
    expect(r.total).toBe(39 + new CreditCard("4242").feeFor(39));
  });

  it("signatureFor() reports which overload shape matched", () => {
    expect(Cashier.signatureFor(50)).toBe("charge(amount: number)");
    expect(Cashier.signatureFor(50, "EUR")).toBe(
      "charge(amount: number, currency: Currency)",
    );
    expect(Cashier.signatureFor([])).toBe("charge(items: LineItem[])");
  });
});
