import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createRenderer,
  assertBaseline,
} from "../../../tests/helpers/render.ts";
import { noop, product, order } from "../../../tests/helpers/fixtures.ts";
import type { CheckoutModel } from "./types.ts";

const model: CheckoutModel = {
  lines: [{ productId: product.id, quantity: 1, product }],
  total: order.total,
  subtotal: order.subtotal,
  shippingFee: 3000,
  canSubmit: true,
  delivery: order.delivery,
  outcome: "success",
  busy: false,
  error: "",
  updateDelivery: noop,
  setOutcome: noop,
  submit: async () => {},
};

test("주문서: 구매 금액·구조와 주문 URL별 폼 구분을 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const html = await renderer.render(
      new URL("./CheckoutView.tsx", import.meta.url),
      "CheckoutView",
      { model },
    );
    assertBaseline("CheckoutView", 0, html);
    assert(html.includes("45,000원"));
    const file = new URL("./useCheckout.ts", import.meta.url);
    assert.equal(
      await renderer.routeKey(file, "useCheckoutKey", "/checkout", "/checkout"),
      "",
    );
    assert.equal(
      await renderer.routeKey(
        file,
        "useCheckoutKey",
        "/checkout",
        "/checkout?product=product-1&quantity=2",
      ),
      "?product=product-1&amp;quantity=2",
    );
    const busy = await renderer.render(
      new URL("./CheckoutView.tsx", import.meta.url),
      "CheckoutView",
      { model: { ...model, busy: true } },
    );
    assert(/<fieldset[^>]*disabled=""/.test(busy));
    assert(busy.includes("처리하는 중…"));
  } finally {
    await renderer.close();
  }
});
