import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createRenderer,
  assertBaseline,
} from "../../../tests/helpers/render.ts";
import { noop, product } from "../../../tests/helpers/fixtures.ts";
import type { ProductDetailModel } from "./types.ts";
import { groupStoryPages } from "../../shared/lib/story.ts";

const model: ProductDetailModel = {
  product,
  quantity: 1,
  setQuantity: noop,
  message: "",
  addToCart: noop,
  toggleFavorite: noop,
  buyNow: noop,
  favorite: true,
  total: product.price,
  canBuy: true,
  priceVisible: false,
  setPriceVisible: noop,
  storyPages: groupStoryPages(product.blocks),
  storyPageIndex: 0,
  setStoryPageIndex: noop,
};

test("상세: 금액 선택 전후의 구매 정보와 HTML을 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const hidden = await renderer.render(
      new URL("./ProductDetailView.tsx", import.meta.url),
      "ProductDetailView",
      { model },
    );
    assertBaseline("ProductDetailView", 0, hidden);
    const purchase = [
      "42,000원",
      "3,000원",
      "남은 재고",
      'type="number"',
      'aria-label="작품 구매"',
    ];
    for (const text of purchase) assert(!hidden.includes(text), text);
    assert(hidden.includes("금액과 구매 정보 보기"));
    assert(hidden.includes(product.summary));
    const visible = await renderer.render(
      new URL("./ProductDetailView.tsx", import.meta.url),
      "ProductDetailView",
      { model: { ...model, priceVisible: true } },
    );
    assertBaseline("ProductDetailView", 1, visible);
    for (const text of purchase) assert(visible.includes(text), text);
    const file = new URL("./useProductDetail.ts", import.meta.url);
    assert.equal(
      await renderer.routeKey(
        file,
        "useProductDetailKey",
        "/products/:id",
        "/products/first",
      ),
      "first",
    );
    assert.equal(
      await renderer.routeKey(
        file,
        "useProductDetailKey",
        "/products/:id",
        "/products/second",
      ),
      "second",
    );
  } finally {
    await renderer.close();
  }
});
