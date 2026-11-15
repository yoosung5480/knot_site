import assert from "node:assert/strict";
import { test } from "node:test";
import { createShopApi } from "../src/behavior/api/createShopApi.ts";
import { seedProducts } from "../src/behavior/data/seedProducts.ts";
import type { ShopState } from "../src/behavior/domain/types.ts";

function setup() {
  let saved: ShopState | null = null;
  const traces: unknown[] = [];
  const storage = {
    load: () => saved,
    save: (state: ShopState) => {
      saved = structuredClone(state);
    },
  };
  const api = createShopApi({
    storage,
    seed: seedProducts,
    onTrace: (trace) => traces.push(trace),
  });
  return { api, storage, traces };
}

const delivery = {
  recipient: "테스트",
  phone: "010-0000-0000",
  address: "예시 주소",
};
const orderInput = (quantity = 1) => ({
  items: [{ productId: "product-1", quantity }],
  delivery,
  source: "cart" as const,
});

test("등록·수정·숨김이 JSON 응답과 재접속 데이터에 반영된다", async () => {
  const { api, storage, traces } = setup();
  const created = await api.saveProduct({
    ...seedProducts[0],
    name: "테스트 작품",
    stock: 2,
  });
  assert((await api.listProducts()).some((item) => item.id === created.id));
  created.name = "응답을 바꿔도 원본은 유지";
  assert.equal(api.getSnapshot().products[0].name, "테스트 작품");
  await api.saveProduct(
    { ...api.getSnapshot().products[0], hidden: true },
    created.id,
  );
  assert(!(await api.listProducts()).some((item) => item.id === created.id));
  const reloaded = createShopApi({ storage, seed: seedProducts });
  assert.equal(reloaded.getSnapshot().products[0].hidden, true);
  assert(traces.length >= 4);
});

test("장바구니 중복 추가 시 수량을 합치고 재고 초과를 차단한다", async () => {
  const { api } = setup();
  await api.addToCart("product-1", 2);
  await api.addToCart("product-1", 1);
  assert.equal(api.getSnapshot().cart[0].quantity, 3);
  await assert.rejects(api.addToCart("product-1", 3), /재고/);
  assert.equal(api.getSnapshot().cart[0].quantity, 3);
  await api.setCartQuantity("product-1", 0);
  assert.equal(api.getSnapshot().cart.length, 0);
});

test("결제 성공은 재고와 장바구니에 정확히 한 번만 반영된다", async () => {
  const { api } = setup();
  await api.addToCart("product-1", 2);
  const order = await api.createOrder(orderInput(2));
  assert.equal(order.total, 87000);
  const first = await api.payOrder(order.id, "success");
  const repeated = await api.payOrder(order.id, "success");
  assert.equal(first.status, "paid");
  assert.deepEqual(first, repeated);
  assert.equal(api.getSnapshot().products[0].stock, 3);
  assert.equal(api.getSnapshot().cart.length, 0);
});

for (const outcome of ["failure", "cancel"] as const) {
  test(`${outcome}: 재고와 장바구니가 유지된다`, async () => {
    const { api } = setup();
    await api.addToCart("product-1", 1);
    const order = await api.createOrder(orderInput());
    const result = await api.payOrder(order.id, outcome);
    assert.equal(result.status, outcome === "failure" ? "failed" : "cancelled");
    assert.equal(api.getSnapshot().products[0].stock, 5);
    assert.equal(api.getSnapshot().cart[0].quantity, 1);
  });
}

test("주문 후 다른 결제가 재고를 소진하면 결제 단계에서 다시 검증한다", async () => {
  const { api } = setup();
  const first = await api.createOrder(orderInput(5));
  const second = await api.createOrder(orderInput(1));
  await api.payOrder(first.id, "success");
  await assert.rejects(api.payOrder(second.id, "success"), /재고/);
  assert.equal(api.getSnapshot().products[0].stock, 0);
  assert.equal(
    api.getSnapshot().orders.find((order) => order.id === second.id)?.status,
    "pending",
  );
});

test("저장 실패는 상태를 부분적으로 변경하지 않는다", async () => {
  const api = createShopApi({
    seed: seedProducts,
    storage: {
      load: () => null,
      save: () => {
        throw new Error("저장 실패");
      },
    },
  });
  const before = api.getSnapshot();
  await assert.rejects(api.addToCart("product-1", 1), /저장 실패/);
  assert.equal(api.getSnapshot(), before);
  assert.equal(before.cart.length, 0);
});

test("잘못된 수량·가격·숨긴 상품 구매를 차단한다", async () => {
  const { api } = setup();
  for (const quantity of [0, -1, 1.5, NaN]) {
    await assert.rejects(api.addToCart("product-1", quantity));
  }
  await assert.rejects(api.saveProduct({ ...seedProducts[0], price: -100 }));
  await api.saveProduct({ ...seedProducts[0], hidden: true }, "product-1");
  await assert.rejects(api.createOrder(orderInput()), /구매할 수 없는/);
});

test("여러 장 이야기·사진 배치를 저장·복원하며 잘못된 블록은 상태에 공개하지 않는다", async () => {
  const { api, storage } = setup();
  const blocks = [
    {
      id: "text-1",
      type: "text" as const,
      content: "첫 이야기",
      align: "center" as const,
      width: "half" as const,
    },
    { id: "page-2", type: "page-break" as const, content: "" },
    {
      id: "photo-2",
      type: "image" as const,
      content: "images/knot-1.svg",
      align: "right" as const,
      width: "full" as const,
    },
  ];
  const product = await api.saveProduct({ ...seedProducts[0], blocks });
  const reloaded = createShopApi({ storage, seed: [] });
  assert.deepEqual(reloaded.getSnapshot().products[0].blocks, blocks);
  const before = api.getSnapshot();
  await assert.rejects(
    api.saveProduct({ ...product, blocks: [blocks[0], blocks[0]] }, product.id),
    /작품 이야기/,
  );
  assert.equal(api.getSnapshot(), before);
});

test("작품을 숨기면 찜 배지에 빈 항목이 남지 않고 장바구니는 삭제 가능하게 유지한다", async () => {
  const { api } = setup();
  await api.toggleFavorite("product-1");
  await api.addToCart("product-1", 1);
  await api.saveProduct({ ...seedProducts[0], hidden: true }, "product-1");
  assert.deepEqual(api.getSnapshot().favorites, []);
  assert.equal(api.getSnapshot().cart.length, 1);
  await api.setCartQuantity("product-1", 0);
  assert.deepEqual(api.getSnapshot().cart, []);
});
