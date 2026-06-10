# Polymorphism, demonstrated

**Polymorphism** = *one name, many behaviors.* This demo shows the two flavors of it side by side — using a small, realistic payments/checkout domain — and makes the difference visible in the browser.

## The two flavors

| | **Override** | **Overload** |
|---|---|---|
| Also called | Subtype / runtime polymorphism | Ad-hoc / compile-time polymorphism |
| What varies | The **object's real type** | The **arguments' shapes** |
| Resolved | At **runtime** (late binding) | At **compile time** (by the type-checker) |
| TS mechanism | `extends` + `abstract` methods | Multiple overload **signatures**, one implementation |
| In this demo | `m.charge(80)` on a mixed `PaymentMethod[]` | `cashier.charge(80)` / `charge(80, "EUR")` / `charge([cart])` |
| File | [`src/PaymentMethod.ts`](src/PaymentMethod.ts), [`src/methods.ts`](src/methods.ts) | [`src/Cashier.ts`](src/Cashier.ts) |

## Three takeaways

1. **Override is the "real" runtime polymorphism.** `PaymentMethod.charge()` is written once and never overridden, yet a `CreditCard`, a `PayPalAccount`, and a `CryptoWallet` each produce different fees and authorizations from the *same* call — because the steps `charge()` delegates to (`feeFor`, `authorize`, `icon`) are dispatched to the actual subclass. That late binding is what lets you loop over a `PaymentMethod[]` and treat everything uniformly.

2. **Overload is a compile-time convenience — and TypeScript does it differently from Java.** TS does **not** emit several methods at runtime. You declare several *signatures* over **one** implementation body; the compiler uses them to permit only valid call shapes and to infer the right return type. The body inspects its arguments and branches.

3. **They compose.** Each overload branch of `Cashier.charge` ultimately calls `this.method.charge(...)` — so an ad-hoc-polymorphic entry point sits on top of subtype-polymorphic machinery. Real codebases mix both freely.

## Run it

```bash
npm install
npm run dev      # open the printed localhost URL
npm test         # Vitest proves both override and overload behavior
npm run build    # tsc (strict) typechecks the overload signatures, then Vite bundles
```

In the browser: hit **"Charge all methods"** and watch one call render three different result cards (override). Then click the three **call-shape buttons** and watch the log report which signature matched (overload).

## Try this

- **Add a fourth payment method** (e.g. `class GiftCard extends PaymentMethod` with a `0` fee). Add one instance to the `methods` array in [`src/main.ts`](src/main.ts) — the override loop renders it with **zero** changes to the charging logic. That's the open/closed payoff of subtype polymorphism.
- **Remove an overload signature** from `Cashier.charge` (say, the `LineItem[]` one) and watch `npm run build` fail at the `charge([cart])` call site — proof the overloads are enforced at compile time, not runtime.
- **Try `cashier.charge("oops")`** in an editor — the type-checker rejects it because no signature matches.
