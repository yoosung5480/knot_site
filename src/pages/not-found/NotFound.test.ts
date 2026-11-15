import assert from "node:assert/strict";
import { test } from "node:test";
import { createRenderer } from "../../../tests/helpers/render.ts";
import { useNotFound } from "./useNotFound.ts";

test("없는 경로: 기존 안내와 홈 링크를 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const html = await renderer.render(
      new URL("./NotFoundPage.tsx", import.meta.url),
      "NotFoundPage",
      {},
    );
    assert.equal(
      html.replace(/ class="[^"]*"/g, ""),
      '<section><h1>페이지를 찾을 수 없어요.</h1><a href="/" data-discover="true">작품 둘러보기</a></section>',
    );
    assert.equal(useNotFound().homePath, "/");
  } finally {
    await renderer.close();
  }
});
