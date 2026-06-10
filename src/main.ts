import "./style.css";
import { PaymentMethod } from "./PaymentMethod";
import { CreditCard, PayPalAccount, CryptoWallet } from "./methods";
import { Cashier } from "./Cashier";
import { money, type ChargeResult, type LineItem } from "./types";

/**
 * UI for the polymorphism demo. Two panels, two flavors of polymorphism:
 *
 *   1. OVERRIDE  — loop one charge() call over a mixed PaymentMethod[].
 *   2. OVERLOAD  — call one cashier.charge(...) three different ways.
 *
 * Vanilla TS + DOM (no framework), matching the rest of the series.
 */

// One instance per concrete method — the override loop iterates over these.
const methods: PaymentMethod[] = [
  new CreditCard("4242"),
  new PayPalAccount("ada@calc.org"),
  new CryptoWallet("ETH"),
];

// A cashier wired to a card, used to demo the overloaded charge() signatures.
const cashier = new Cashier(new CreditCard("4242"));

// A sample cart for the charge(items) overload.
const CART: LineItem[] = [
  { name: "Mug", price: 12, qty: 2 },
  { name: "Sticker pack", price: 3, qty: 5 },
  { name: "T-shirt", price: 22, qty: 1 },
];

const app = document.querySelector<HTMLDivElement>("#app")!;

app.innerHTML = `
  <header>
    <h1>Polymorphism, two ways</h1>
    <p>
      Polymorphism = "one name, many behaviors." There are two flavors, and they
      resolve at different times. Try each panel and watch how one call adapts.
    </p>
  </header>

  <section class="panel">
    <span class="kicker">Override · resolved at runtime</span>
    <h2>One <code>charge()</code> call, three behaviors</h2>
    <p class="sub">
      Every method below is a <code>PaymentMethod</code>. We loop over them and
      call the <em>identical</em> <code>m.charge(amount)</code> on each — yet the
      fees and authorizations differ, because the real subclass behind each
      variable is chosen at runtime.
    </p>
    <div class="controls">
      <label class="amt" for="amount">Subtotal</label>
      <input id="amount" type="number" value="80" min="0" step="1" />
      <button data-act="charge-all">Charge all methods →</button>
    </div>
    <div class="cards" id="cards"></div>
    <p class="caption">
      <strong>Same call site, different runtime type → different behavior.</strong>
      That is override (subtype) polymorphism.
    </p>
  </section>

  <section class="panel">
    <span class="kicker">Overload · resolved at compile time</span>
    <h2>One <code>cashier.charge(...)</code>, three argument shapes</h2>
    <p class="sub">
      The cashier's <code>charge</code> has three overload signatures but one
      implementation. The compiler picks the matching signature from the
      arguments you pass. Click each call shape:
    </p>
    <div class="calls">
      <button class="ghost" data-act="ovl-amount">charge(80)</button>
      <button class="ghost" data-act="ovl-currency">charge(80, "EUR")</button>
      <button class="ghost" data-act="ovl-items">charge([cart])</button>
      <button data-act="ovl-clear">clear</button>
    </div>
    <div class="log" id="log"><span class="line empty">// click a call above…</span></div>
    <p class="caption">
      <strong>Same method name, different argument shapes → matched by the type-checker.</strong>
      That is overload (ad-hoc) polymorphism. Note each call still delegates to
      the override-polymorphic <code>method.charge()</code> underneath.
    </p>
  </section>

  <footer>
    Source: <code>src/PaymentMethod.ts</code> + <code>src/methods.ts</code> (override),
    <code>src/Cashier.ts</code> (overload). Run <code>npm test</code> to see both proven.
  </footer>
`;

const el = <T extends HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

// CSS class per method, by display order, so cards get their accent color.
const cardClass = ["card", "paypal", "crypto"];

function renderCards(amount: number): void {
  const host = el<HTMLDivElement>("cards");
  host.innerHTML = methods
    .map((m, i) => {
      const r = m.charge(amount); // <-- the polymorphic call
      return resultCard(r, cardClass[i]);
    })
    .join("");
}

function resultCard(r: ChargeResult, cls: string): string {
  return `
    <div class="rcard ${cls}">
      <div class="head"><span class="ico">${r.icon}</span> ${r.method}</div>
      <div class="row"><span class="k">Subtotal</span><span>${money(r.subtotal, r.currency)}</span></div>
      <div class="row"><span class="k">Fee</span><span>${money(r.fee, r.currency)}</span></div>
      <div class="row total"><span class="k">Total</span><span>${money(r.total, r.currency)}</span></div>
      <div class="auth">${r.auth}</div>
    </div>`;
}

const logLines: string[] = [];

function logCall(call: string, sig: string, r: ChargeResult): void {
  logLines.push(
    `<div class="line"><span class="call">› cashier.${call}</span>` +
      `  <span class="sig">// matched ${sig}</span><br>` +
      `<span class="out">  → ${money(r.total, r.currency)} ${r.currency} via ${r.method}</span></div>`,
  );
  el<HTMLDivElement>("log").innerHTML = logLines.join("");
}

function currentAmount(): number {
  const v = Number(el<HTMLInputElement>("amount").value);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

app.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement).closest("button");
  if (!target) return;
  const act = target.dataset.act;
  const amount = currentAmount();

  switch (act) {
    case "charge-all":
      renderCards(amount);
      break;

    case "ovl-amount":
      logCall(`charge(${amount})`, Cashier.signatureFor(amount), cashier.charge(amount));
      break;

    case "ovl-currency":
      logCall(
        `charge(${amount}, "EUR")`,
        Cashier.signatureFor(amount, "EUR"),
        cashier.charge(amount, "EUR"),
      );
      break;

    case "ovl-items": {
      const count = CART.reduce((n, i) => n + i.qty, 0);
      logCall(
        `charge([${count} items])`,
        Cashier.signatureFor(CART),
        cashier.charge(CART),
      );
      break;
    }

    case "ovl-clear":
      logLines.length = 0;
      el<HTMLDivElement>("log").innerHTML =
        '<span class="line empty">// click a call above…</span>';
      break;
  }
});

// Initial render so the override panel isn't empty on load.
renderCards(currentAmount());
