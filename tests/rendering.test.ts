import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";
import { seedProducts } from "../src/behavior/data/seedProducts.ts";
import { groupStoryPages } from "../src/behavior/lib/story.ts";

const noop = () => {};
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

test("전시·가격 선택·이야기 편집·구매 화면의 전달 계약을 검증한다", async (t) => {
  Object.assign(globalThis, {
    window: {
      SHOP_BRAND: {
        name: "정담은청",
        subtitle: "손으로 엮는 다정한 일상",
        description: "공방 소개",
      },
    },
  });
  const server = await createServer({
    server: { middlewareMode: true, watch: null, ws: false },
    appType: "custom",
  });
  try {
    async function render(
      file: string,
      name: string,
      props: Record<string, unknown>,
    ) {
      const module = await server.ssrLoadModule(`/src/design/${file}`);
      return renderToStaticMarkup(
        createElement(MemoryRouter, {}, createElement(module[name], props)),
      );
    }
    const product = structuredClone(seedProducts[0]);
    const second = structuredClone(seedProducts[1]);
    const landing = {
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
    const detail = {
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
    const seller = {
      form: product,
      storyPages: groupStoryPages(product.blocks),
      products: [product],
      orders: [],
      categories: landing.categories,
      colors: landing.colors,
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
      insertImages: noop,
      uploadImage: noop,
      save: noop,
      useExample: noop,
    };

    await t.test(
      "기본 전시 목록은 가격을 숨기고 참고 사진 없이 소개와 작품별 체크박스를 표시한다",
      async () => {
        const html = await render(
          "pages/landing/LandingView.tsx",
          "LandingView",
          { model: landing },
        );
        assert(!html.includes("42,000원"));
        assert(!html.includes("24,000원"));
        assert(!html.includes("images/exhibition/"));
        assert(html.includes("공방의 전시 소개"));
        assert(html.includes("한 올의 시간,"));
        assert(html.includes(`${product.name} 금액 보기`));
        assert(html.includes(`${second.name} 금액 보기`));
        assert(html.includes("찜한 작품만 보기"));
      },
    );
    await t.test(
      "선택한 작품의 가격만 공개하며 다른 카드의 가격은 숨긴다",
      async () => {
        const html = await render(
          "pages/landing/LandingView.tsx",
          "LandingView",
          { model: { ...landing, revealedPriceIds: [product.id] } },
        );
        assert(html.includes("42,000원"));
        assert(!html.includes("24,000원"));
        assert(html.includes("장바구니에 담기"));
      },
    );
    await t.test(
      "상세는 기본적으로 가격·배송비·수량·재고·구매 바를 숨긴다",
      async () => {
        const html = await render(
          "pages/detail/ProductDetailView.tsx",
          "ProductDetailView",
          { model: detail },
        );
        for (const text of [
          "42,000원",
          "3,000원",
          "남은 재고",
          'type="number"',
          'aria-label="작품 구매"',
        ])
          assert(!html.includes(text), text);
        assert(html.includes("금액과 구매 정보 보기"));
        assert(html.includes(product.summary));
      },
    );
    await t.test(
      "상세 가격 공개 후 수량 선택·장바구니·구매와 합계를 사용할 수 있다",
      async () => {
        const html = await render(
          "pages/detail/ProductDetailView.tsx",
          "ProductDetailView",
          { model: { ...detail, priceVisible: true } },
        );
        for (const text of [
          "42,000원",
          "3,000원",
          "남은 재고",
          'type="number"',
          'aria-label="작품 구매"',
        ])
          assert(html.includes(text), text);
      },
    );
    await t.test(
      "페이지 구분은 사진으로 표시하지 않고 현재 장의 평문을 안전하게 표시한다",
      async () => {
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
        const first = await render(
          "components/story/StoryView.tsx",
          "StoryView",
          { pages, activePage: 0, onPageChange: noop, title: "작품" },
        );
        assert(first.includes("첫 장 이야기"));
        assert(!first.includes("두 번째 장"));
        assert(first.includes("다음 장"));
        const secondPage = await render(
          "components/story/StoryView.tsx",
          "StoryView",
          { pages, activePage: 1, onPageChange: noop, title: "작품" },
        );
        assert(!secondPage.includes("첫 장 이야기"));
        assert(secondPage.includes("&lt;script&gt;"));
        assert(!secondPage.includes("<script>"));
        assert(!secondPage.includes("<img"));
      },
    );
    await t.test(
      "편집기는 모든 블록 사이 삽입·드래그 손잡이·키보드 대체·사진 여러 장 선택을 제공한다",
      async () => {
        const html = await render(
          "pages/seller/DescriptionEditorView.tsx",
          "DescriptionEditorView",
          { model: seller },
        );
        assert(html.includes("02. 작품 이야기"));
        for (let i = 1; i <= product.blocks.length + 1; i++) {
          assert(html.includes(`${i}번째 위치에 글 삽입`));
          assert(html.includes(`${i}번째 위치에 사진 삽입`));
          assert(html.includes(`${i}번째 위치에 새 장 삽입`));
        }
        assert(html.includes('draggable="true"'));
        assert(html.includes("블록 위로 이동"));
        assert(html.includes("블록 아래로 이동"));
        assert(html.includes('multiple=""'));
        assert(html.includes("이야기 미리보기"));
      },
    );
    await t.test("저장 중 편집기는 조작을 잠근다", async () => {
      const html = await render(
        "pages/seller/DescriptionEditorView.tsx",
        "DescriptionEditorView",
        { model: { ...seller, imageTasks: 1 } },
      );
      assert(/<fieldset[^>]*disabled=""/.test(html));
      assert(!html.includes('draggable="true"'));
      assert(html.includes("사진을 준비하고 있어요"));
    });
    await t.test(
      "장바구니·주문서·주문 결과의 금액 표시와 기존 구조를 유지한다",
      async () => {
        const order = {
          id: "order-test",
          items: [
            {
              productId: product.id,
              quantity: 1,
              name: product.name,
              unitPrice: product.price,
            },
          ],
          delivery: {
            recipient: "테스트",
            phone: "010-0000-0000",
            address: "예시 주소",
          },
          subtotal: product.price,
          shippingFee: 3000,
          total: product.price + 3000,
          status: "paid",
          source: "cart",
          createdAt: "2026-11-14T00:00:00Z",
        };
        const entries = [
          {
            file: "components/cart/CartView.tsx",
            name: "CartView",
            model: {
              lines: [
                {
                  productId: product.id,
                  quantity: 1,
                  product,
                  unavailable: false,
                },
              ],
              total: product.price,
              canOrder: true,
              message: "",
              changeQuantity: noop,
              checkout: noop,
              onClose: noop,
            },
          },
          {
            file: "pages/checkout/CheckoutView.tsx",
            name: "CheckoutView",
            model: {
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
              submit: noop,
            },
          },
          {
            file: "pages/checkout/CheckoutView.tsx",
            name: "OrderResultView",
            model: { order, title: "마음을 담은 주문이 완료됐어요." },
          },
        ];
        const old = JSON.parse(
          await readFile(
            new URL("./fixtures/rendering-baseline.json", import.meta.url),
            "utf8",
          ),
        );
        for (const entry of entries) {
          const html = await render(entry.file, entry.name, {
            model: entry.model,
            dialogRef: { current: null },
          });
          assert(
            html.includes(entry.name === "CartView" ? "42,000원" : "45,000원"),
          );
          assert.equal(
            hash(html.replace(/ class="[^"]*"/g, "")),
            old[entry.name],
            entry.name,
          );
        }
      },
    );
  } finally {
    await server.close();
    Reflect.deleteProperty(globalThis, "window");
  }
});
