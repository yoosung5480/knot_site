import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createRenderer,
  assertBaseline,
} from "../../../tests/helpers/render.ts";
import { noop, product } from "../../../tests/helpers/fixtures.ts";
import type { SellerModel } from "./types.ts";
import { groupStoryPages } from "../../shared/lib/story.ts";

const model: SellerModel = {
  form: product,
  storyPages: groupStoryPages(product.blocks),
  products: [product],
  orders: [],
  categories: ["노리개", "키링", "팔찌", "장식"],
  colors: ["빨강", "초록", "파랑", "아이보리", "분홍"],
  savedId: product.id,
  message: "",
  saving: false,
  imageTasks: 0,
  isMissing: false,
  updateField: noop,
  addBlock: noop,
  updateBlock: noop,
  removeBlock: noop,
  moveBlock: noop,
  reorderBlock: noop,
  setBlockLayout: noop,
  insertImages: async () => {},
  uploadImage: async () => {},
  save: async () => {},
  useExample: noop,
  editor: {
    draggingId: null,
    dropIndex: null,
    preview: false,
    previewPage: 0,
    setDraggingId: noop,
    setDropIndex: noop,
    togglePreview: noop,
    setPreviewPage: noop,
  },
};

test("판매자: 편집기 삽입·드래그·잠금과 새 폼 구분을 유지한다", async () => {
  const renderer = await createRenderer();
  try {
    const file = new URL("./DescriptionEditorView.tsx", import.meta.url);
    const html = await renderer.render(file, "DescriptionEditorView", {
      model,
    });
    assertBaseline("DescriptionEditorView", 0, html);
    assert(html.includes("02. 작품 이야기"));
    for (let i = 1; i <= product.blocks.length + 1; i++) {
      for (const text of ["글 삽입", "사진 삽입", "새 장 삽입"])
        assert(html.includes(`${i}번째 위치에 ${text}`));
    }
    for (const text of [
      'draggable="true"',
      "블록 위로 이동",
      "블록 아래로 이동",
      'multiple=""',
      "이야기 미리보기",
    ])
      assert(html.includes(text), text);
    const locked = await renderer.render(file, "DescriptionEditorView", {
      model: { ...model, imageTasks: 1 },
    });
    assertBaseline("DescriptionEditorView", 1, locked);
    assert(/<fieldset[^>]*disabled=""/.test(locked));
    assert(!locked.includes('draggable="true"'));
    assert(locked.includes("사진을 준비하고 있어요"));
    const preview = await renderer.render(file, "DescriptionEditorView", {
      model: { ...model, editor: { ...model.editor, preview: true } },
    });
    assert(preview.includes("편집 계속하기"));
    assert(!preview.includes('draggable="true"'));
    const full = await renderer.render(
      new URL("./SellerView.tsx", import.meta.url),
      "SellerView",
      { model },
    );
    assert(full.includes("02. 작품 이야기"));
    assert(full.includes("작품 저장"));
    const hook = new URL("./useSeller.ts", import.meta.url);
    assert.equal(
      await renderer.routeKey(
        hook,
        "useSellerKey",
        "/admin/products",
        "/admin/products",
        "visit-1",
      ),
      "new:visit-1",
    );
    assert.equal(
      await renderer.routeKey(
        hook,
        "useSellerKey",
        "/admin/products/:id/edit",
        "/admin/products/product-1/edit",
        "visit-2",
      ),
      "product-1:visit-2",
    );
    assert.equal(
      await renderer.routeKey(
        hook,
        "useSellerKey",
        "/admin/products/:id/edit",
        "/admin/products/product-1/edit",
        "visit-3",
      ),
      "product-1:visit-3",
    );
  } finally {
    await renderer.close();
  }
});
