import assert from "node:assert/strict";
import { test } from "node:test";
import { createRenderer, assertBaseline } from "./helpers/render.ts";
import { noop, product } from "./helpers/fixtures.ts";
import { groupStoryPages } from "../src/shared/lib/story.ts";
import type { CartModel } from "../src/shared/types.ts";

test("공통 이야기: 장 구분·평문 이스케이프를 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const pages = groupStoryPages([
      { id: "one", type: "text", content: "첫 장 이야기" },
      { id: "break", type: "page-break", content: "" },
      {
        id: "two",
        type: "text",
        content: "<script>alert(1)</script>두 번째 장",
        align: "right",
        width: "half",
      },
    ]);
    const file = new URL(
      "../src/shared/ui/story/StoryView.tsx",
      import.meta.url,
    );
    const first = await renderer.render(file, "StoryView", {
      pages,
      activePage: 0,
      onPageChange: noop,
      title: "작품",
    });
    assertBaseline("StoryView", 0, first);
    assert(first.includes("첫 장 이야기"));
    assert(!first.includes("두 번째 장"));
    assert(first.includes("다음 장"));
    const second = await renderer.render(file, "StoryView", {
      pages,
      activePage: 1,
      onPageChange: noop,
      title: "작품",
    });
    assertBaseline("StoryView", 1, second);
    assert(!second.includes("첫 장 이야기"));
    assert(second.includes("&lt;script&gt;"));
    assert(!second.includes("<script>"));
    assert(!second.includes("<img"));
  } finally {
    await renderer.close();
  }
});

test("공통 장바구니: 금액·구조·주문 진입을 유지한다", async () => {
  const renderer = await createRenderer();
  const model: CartModel = {
    lines: [
      { productId: product.id, quantity: 1, product, unavailable: false },
    ],
    total: product.price,
    canOrder: true,
    message: "",
    changeQuantity: noop,
    checkout: noop,
    onClose: noop,
  };
  try {
    const html = await renderer.render(
      new URL("../src/shared/ui/cart/CartView.tsx", import.meta.url),
      "CartView",
      { model, dialogRef: { current: null } },
    );
    assertBaseline("CartView", 0, html);
    assert(html.includes("42,000원"));
  } finally {
    await renderer.close();
  }
});
