import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createRenderer,
  assertBaseline,
} from "../../../tests/helpers/render.ts";
import { order } from "../../../tests/helpers/fixtures.ts";
import type { OrderResultModel } from "./types.ts";

const model: OrderResultModel = {
  order,
  title: "마음을 담은 주문이 완료됐어요.",
};

test("주문 결과: 독립 모듈로 이동해도 결과·금액·링크를 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const html = await renderer.render(
      new URL("./OrderResultView.tsx", import.meta.url),
      "OrderResultView",
      { model },
    );
    assertBaseline("OrderResultView", 0, html);
    assert(html.includes("45,000원"));
    assert(html.includes('href="/admin/products"'));
    const missing = await renderer.render(
      new URL("./OrderResultView.tsx", import.meta.url),
      "OrderResultView",
      { model: { order: undefined, title: "주문을 찾을 수 없어요." } },
    );
    assert(missing.includes("주문을 찾을 수 없어요."));
    assert(!missing.includes("45,000원"));
  } finally {
    await renderer.close();
  }
});
