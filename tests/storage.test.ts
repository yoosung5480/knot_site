import assert from "node:assert/strict";
import { test } from "node:test";
import { createBrowserStorage } from "../src/behavior/api/storage.ts";
import { createShopApi } from "../src/behavior/api/createShopApi.ts";
import { seedProducts } from "../src/behavior/data/seedProducts.ts";
import type { ShopState } from "../src/behavior/domain/types.ts";

test("기존 저장 키의 상품·주문 복원, 저장 후 알림, 구독 해제를 유지한다", async () => {
  const values = new Map<string, string>();
  let failWrites = false;
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (failWrites) throw new Error("QuotaExceededError");
        values.set(key, value);
      },
    },
  });
  try {
    const storage = createBrowserStorage();
    assert.equal(storage.load(), null);
    const api = createShopApi({ storage, seed: seedProducts });
    let notifications = 0;
    const stop = api.subscribe(() => {
      notifications += 1;
      assert.deepEqual(storage.load(), api.getSnapshot());
    });
    const product = await api.saveProduct({
      ...seedProducts[0],
      name: "ㅁㄴㅇㄹ",
    });
    const order = await api.createOrder({
      items: [{ productId: product.id, quantity: 1 }],
      delivery: {
        recipient: "테스트",
        phone: "010-0000-0000",
        address: "예시",
      },
      source: "direct",
    });
    await api.payOrder(order.id, "success");
    assert.equal(notifications, 3);
    assert(values.has("knot-shop-v1"));
    const reloaded = createShopApi({ storage, seed: [] });
    assert.equal(reloaded.getSnapshot().products[0].name, "ㅁㄴㅇㄹ");
    assert.equal(reloaded.getSnapshot().orders[0].status, "paid");
    stop();
    await api.toggleFavorite(product.id);
    assert.equal(notifications, 3);
    const beforeFailure = api.getSnapshot();
    const storedBeforeFailure = values.get("knot-shop-v1");
    failWrites = true;
    await assert.rejects(api.addToCart(product.id, 1), /저장되지 않았습니다/);
    assert.equal(api.getSnapshot(), beforeFailure);
    assert.equal(values.get("knot-shop-v1"), storedBeforeFailure);

    values.set("knot-shop-v1", "broken json");
    assert.equal(storage.load()?.products.length, 0);
    assert.match(storage.getNotice!(), /저장 데이터 형식/);
    assert.equal(values.get("knot-shop-v1"), "broken json");
    values.set("knot-shop-v1", JSON.stringify({ products: [] }));
    assert.equal(storage.load()?.products.length, 0);
    assert.match(storage.getNotice!(), /저장 데이터 형식/);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("저장 실패 시 스냅샷 변경·구독 알림을 공개하지 않는다", async () => {
  let saves = 0;
  const api = createShopApi({
    seed: seedProducts,
    storage: {
      load: (): ShopState | null => null,
      save: () => {
        saves += 1;
        throw new Error("디스크 오류");
      },
    },
  });
  let notifications = 0;
  api.subscribe(() => {
    notifications += 1;
  });
  const before = api.getSnapshot();
  await assert.rejects(
    api.saveProduct({ ...seedProducts[0], name: "저장 실패" }),
    /디스크 오류/,
  );
  assert.equal(saves, 1);
  assert.equal(notifications, 0);
  assert.equal(api.getSnapshot(), before);
});
