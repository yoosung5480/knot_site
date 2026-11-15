import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createBrowserStorage,
  SHOP_STORAGE_KEY,
  VISITOR_STORAGE_KEY,
} from "../src/behavior/api/storage.ts";
import { createShopApi } from "../src/behavior/api/createShopApi.ts";
import { seedProducts } from "../src/behavior/data/seedProducts.ts";

function browserFixture() {
  const originalStorage = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const values = new Map<string, string>();
  const writes: string[] = [];
  const events = new EventTarget();
  let blocked = false;
  let failKey = "";
  const store = {
    getItem(key: string) {
      if (blocked) throw new Error("SecurityError");
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      if (blocked || key === failKey) throw new Error("QuotaExceededError");
      writes.push(key);
      values.set(key, value);
    },
    removeItem(key: string) {
      values.delete(key);
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: store,
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: events,
  });
  return {
    values,
    writes,
    block(value: boolean) {
      blocked = value;
    },
    fail(key: string) {
      failKey = key;
    },
    dispatch(key: string | null) {
      events.dispatchEvent(
        Object.assign(new Event("storage"), { key, storageArea: store }),
      );
    },
    restore() {
      if (originalStorage)
        Object.defineProperty(globalThis, "localStorage", originalStorage);
      else Reflect.deleteProperty(globalThis, "localStorage");
      if (originalWindow)
        Object.defineProperty(globalThis, "window", originalWindow);
      else Reflect.deleteProperty(globalThis, "window");
    },
  };
}

const openShop = (seed = seedProducts) =>
  createShopApi({ seed, storage: createBrowserStorage(seed) });

test("비회원 목록은 ID·수량만 저장하며 재접속 시 최신 배포 상품과 결합한다", async () => {
  const browser = browserFixture();
  try {
    const api = openShop();
    await api.toggleFavorite("product-1");
    await api.addToCart("product-1", 2);
    assert(
      !browser.values.has(SHOP_STORAGE_KEY),
      "찜·장바구니 때문에 상품·사진·주문을 복제하지 않음",
    );
    const raw = browser.values.get(VISITOR_STORAGE_KEY)!;
    assert.deepEqual(JSON.parse(raw), {
      version: 1,
      favorites: ["product-1"],
      cart: [{ productId: "product-1", quantity: 2 }],
    });
    const updatedSeed = seedProducts.map((product) => ({
      ...product,
      price: product.price + 1000,
    }));
    const reloaded = openShop(updatedSeed);
    assert.equal(reloaded.getSnapshot().products[0].price, 43000);
    assert.deepEqual(reloaded.getSnapshot().cart, api.getSnapshot().cart);
    assert.deepEqual(reloaded.getSnapshot().favorites, ["product-1"]);
  } finally {
    browser.restore();
  }
});

test("기존 v1 목록은 보존하며 새 키로 옮기고 삭제한 목록이 다시 살아나지 않는다", async () => {
  const browser = browserFixture();
  try {
    browser.values.set(
      SHOP_STORAGE_KEY,
      JSON.stringify({
        products: seedProducts,
        orders: [],
        favorites: ["product-1"],
        cart: [{ productId: "product-1", quantity: 1 }],
      }),
    );
    const api = openShop();
    assert.deepEqual(api.getSnapshot().favorites, ["product-1"]);
    await api.addToCart("product-1", 1);
    assert.equal(api.getSnapshot().cart[0].quantity, 2);
    const catalog = JSON.parse(browser.values.get(SHOP_STORAGE_KEY)!);
    assert.deepEqual(catalog.products, seedProducts);
    assert.deepEqual(catalog.favorites, []);
    assert.deepEqual(catalog.cart, []);
    browser.values.delete(VISITOR_STORAGE_KEY);
    const reloaded = openShop();
    assert.deepEqual(reloaded.getSnapshot().favorites, []);
    assert.deepEqual(reloaded.getSnapshot().cart, []);
  } finally {
    browser.restore();
  }
});

test("다른 탭 변경·전체 삭제를 화면에 알리고 이벤트를 놓쳐도 다음 요청 전에 읽는다", async () => {
  const browser = browserFixture();
  try {
    const first = openShop();
    const second = openShop();
    let notifications = 0;
    const stop = second.subscribe(() => {
      notifications += 1;
    });
    await first.toggleFavorite("product-1");
    browser.dispatch(VISITOR_STORAGE_KEY);
    assert.deepEqual(second.getSnapshot().favorites, ["product-1"]);
    assert.equal(notifications, 1);
    await first.addToCart("product-1", 1);
    await second.addToCart("product-1", 1); // storage 이벤트 없이 최신 확정 수량 반영
    assert.equal(second.getSnapshot().cart[0].quantity, 2);
    browser.values.clear();
    browser.dispatch(null);
    assert.equal(second.getSnapshot().cart.length, 0);
    stop();
    const before = notifications;
    browser.dispatch(VISITOR_STORAGE_KEY);
    assert.equal(notifications, before);
  } finally {
    browser.restore();
  }
});

test("손상된 방문자 목록만 복구하며 상품·주문과 원본 문자열은 지우지 않는다", async () => {
  const browser = browserFixture();
  try {
    const raw = JSON.stringify({
      products: seedProducts,
      orders: [],
      favorites: [],
      cart: [],
    });
    browser.values.set(SHOP_STORAGE_KEY, raw);
    for (const invalid of [
      "broken",
      JSON.stringify({
        version: 1,
        favorites: [],
        cart: [{ productId: "product-1", quantity: -2 }],
      }),
    ]) {
      browser.values.set(VISITOR_STORAGE_KEY, invalid);
      const api = openShop();
      assert.equal(api.getSnapshot().products.length, seedProducts.length);
      assert.deepEqual(api.getSnapshot().cart, []);
      assert.match(api.getStorageNotice(), /읽을 수 없어/);
      assert.equal(browser.values.get(SHOP_STORAGE_KEY), raw);
      assert.equal(browser.values.get(VISITOR_STORAGE_KEY), invalid);
      await api.toggleFavorite("product-1");
      assert.equal(api.getStorageNotice(), "");
    }
  } finally {
    browser.restore();
  }
});

test("저장소 접근 거부에도 전시는 열리고 저장 실패를 성공으로 표시하지 않는다", async () => {
  const browser = browserFixture();
  try {
    browser.block(true);
    const api = openShop();
    assert.equal(api.getSnapshot().products.length, seedProducts.length);
    assert.match(api.getStorageNotice(), /유지할 수 없습니다/);
    const before = api.getSnapshot();
    await assert.rejects(
      api.toggleFavorite("product-1"),
      /저장되지 않았습니다/,
    );
    assert.equal(api.getSnapshot(), before);
    browser.block(false);
    await api.toggleFavorite("product-1");
    assert.deepEqual(api.getSnapshot().favorites, ["product-1"]);
    assert.equal(api.getStorageNotice(), "");
  } finally {
    browser.restore();
  }
});

test("방문자 저장 실패 시 먼저 쓴 상품 데이터를 되돌리고 상태 알림을 내보내지 않는다", async () => {
  const browser = browserFixture();
  try {
    const api = openShop();
    const before = api.getSnapshot();
    let notifications = 0;
    const stop = api.subscribe(() => {
      notifications += 1;
    });
    browser.fail(VISITOR_STORAGE_KEY);
    await assert.rejects(
      api.saveProduct({ ...seedProducts[0], name: "실패한 작품" }),
      /저장되지 않았습니다/,
    );
    assert(!browser.values.has(SHOP_STORAGE_KEY));
    assert.equal(api.getSnapshot(), before);
    assert.equal(notifications, 0);
    stop();
  } finally {
    browser.restore();
  }
});

test("배포에서 사라진 작품은 목록을 정리하고 숨김·재고 부족 작품은 삭제 가능하게 남긴다", async () => {
  const browser = browserFixture();
  try {
    browser.values.set(
      VISITOR_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        favorites: ["removed", "product-1"],
        cart: [
          { productId: "removed", quantity: 1 },
          { productId: "product-1", quantity: 2 },
        ],
      }),
    );
    const catalog = seedProducts.map((product) => ({
      ...product,
      hidden: product.id === "product-1",
    }));
    const api = openShop(catalog);
    assert.deepEqual(api.getSnapshot().favorites, []);
    assert.deepEqual(api.getSnapshot().cart, [
      { productId: "product-1", quantity: 2 },
    ]);
    assert.match(api.getStorageNotice(), /전시가 종료/);
    await api.setCartQuantity("product-1", 0);
    assert.deepEqual(api.getSnapshot().cart, []);
  } finally {
    browser.restore();
  }
});

test("손상된 작품 원본을 덮어쓰지 않고 기본 전시와 비회원 목록은 계속 사용할 수 있다", async () => {
  const browser = browserFixture();
  try {
    browser.values.set(SHOP_STORAGE_KEY, "broken-catalog");
    const api = openShop();
    assert.equal(api.getSnapshot().products.length, seedProducts.length);
    assert.match(api.getStorageNotice(), /원본은 보존/);
    await api.toggleFavorite("product-1");
    assert.deepEqual(api.getSnapshot().favorites, ["product-1"]);
    await assert.rejects(
      api.saveProduct({ ...seedProducts[0], name: "원본 덮어쓰기 금지" }),
      /저장되지 않았습니다/,
    );
    assert.equal(browser.values.get(SHOP_STORAGE_KEY), "broken-catalog");
  } finally {
    browser.restore();
  }
});
