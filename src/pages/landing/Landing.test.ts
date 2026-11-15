import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createRenderer,
  assertBaseline,
} from "../../../tests/helpers/render.ts";
import { noop, product, second } from "../../../tests/helpers/fixtures.ts";
import type { LandingModel } from "./types.ts";

const model: LandingModel = {
  products: [product, second],
  favorites: [product.id],
  categories: ["노리개", "키링", "팔찌", "장식"],
  colors: ["빨강", "초록", "파랑", "아이보리", "분홍"],
  category: "전체",
  color: "",
  maximumPrice: "",
  availableOnly: false,
  favoritesOnly: false,
  showNotice: false,
  message: "",
  revealedPriceIds: [],
  changeFilter: noop,
  addToCart: noop,
  toggleFavorite: noop,
  resetFilters: noop,
  setPriceVisible: noop,
};

test("전시 목록: 기본 가격 숨김과 작품별 공개를 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const hidden = await renderer.render(
      new URL("./LandingView.tsx", import.meta.url),
      "LandingView",
      { model },
    );
    assertBaseline("LandingView", 0, hidden);
    assert(!hidden.includes("42,000원"));
    assert(!hidden.includes("24,000원"));
    assert(!hidden.includes("images/exhibition/"));
    for (const text of [
      "공방의 전시 소개",
      "한 올의 시간,",
      `${product.name} 금액 보기`,
      `${second.name} 금액 보기`,
      "찜한 작품만 보기",
    ])
      assert(hidden.includes(text), text);
    const visible = await renderer.render(
      new URL("./LandingView.tsx", import.meta.url),
      "LandingView",
      { model: { ...model, revealedPriceIds: [product.id] } },
    );
    assertBaseline("LandingView", 1, visible);
    assert(visible.includes("42,000원"));
    assert(!visible.includes("24,000원"));
    assert(visible.includes("장바구니에 담기"));
  } finally {
    await renderer.close();
  }
});
