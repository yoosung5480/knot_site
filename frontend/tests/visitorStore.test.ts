import assert from "node:assert/strict";
import { test } from "node:test";
import { createShopApi } from "../src/shared/api/createShopApi.ts";
import { createLocalProvider } from "../src/shared/api/localAdapter.ts";
import { seedProducts } from "../src/shared/data/seedProducts.ts";
import type { CartLine, ShopState } from "../src/shared/domain/types.ts";
import { createVisitorStorage } from "../src/shared/visitor/storage.ts";
import { createVisitorStore } from "../src/shared/visitor/store.ts";

function fixture(kind: "guest" | "member") {
  let saved: ShopState | null = null;
  let failWrites = false;
  let initializationError = false;
  let failMemberRead = false;
  const shop = createShopApi({
    seed: seedProducts,
    storage: {
      load: () => saved,
      save: (state) => {
        if (failWrites) throw new Error("저장 실패");
        saved = state;
      },
    },
  });
  const storage = createVisitorStorage(shop);
  const calls: string[] = [];
  let memberCart: CartLine[] = [];
  const memberListeners = new Set<() => void>();
  const store = createVisitorStore({
    async getSession() {
      calls.push("session");
      if (initializationError) throw new Error("세션 조회 실패");
      return { kind, canManageProducts: true };
    },
    getStorage: () => storage,
    subscribeMemberCart(notify) {
      memberListeners.add(notify);
      return () => {
        memberListeners.delete(notify);
      };
    },
    memberCart: {
      async getCart() {
        calls.push("getCart");
        if (failMemberRead) throw new Error("회원 카트 조회 실패");
        return structuredClone(memberCart);
      },
      async addCartItem(productId: string, quantity = 1) {
        calls.push("addCartItem");
        memberCart = [{ productId, quantity }];
        return structuredClone(memberCart);
      },
      async setCartQuantity(productId: string, quantity: number) {
        calls.push("setCartQuantity");
        memberCart = quantity > 0 ? [{ productId, quantity }] : [];
        return structuredClone(memberCart);
      },
    },
  });
  return {
    shop,
    store,
    calls,
    setFailWrites: (fail: boolean) => {
      failWrites = fail;
    },
    setInitializationError: (fail: boolean) => {
      initializationError = fail;
    },
    setFailMemberRead: (fail: boolean) => {
      failMemberRead = fail;
    },
    clearRemoteMemberCart() {
      memberCart = [];
      memberListeners.forEach((notify) => notify());
    },
  };
}

test("비회원은 회원 API를 호출하지 않고 저장이 성공한 수량과 찜만 구독자에게 공개한다", async () => {
  const { store, calls, shop, setFailWrites } = fixture("guest");
  const stop = store.subscribe(() => {});
  try {
    await Promise.all([store.initialize(), store.initialize()]);
    await store.toggleFavorite("product-1");
    await store.addToCart("product-1", 2);
    await store.setCartQuantity("product-1", 1);
    const before = store.getSnapshot();
    assert.deepEqual(before.favorites, ["product-1"]);
    assert.deepEqual(before.cart, [{ productId: "product-1", quantity: 1 }]);
    assert.deepEqual(calls, ["session"]);
    assert.equal("products" in before, false);
    assert.equal("orders" in before, false);
    setFailWrites(true);
    await assert.rejects(store.setCartQuantity("product-1", 0), /저장 실패/);
    assert.equal(store.getSnapshot(), before);
    setFailWrites(false);

    const order = await shop.createOrder({
      source: "cart",
      items: before.cart,
      delivery: { recipient: "유진", phone: "010-0000-0000", address: "서울" },
    });
    await shop.payOrder(order.id, "success");
    assert.deepEqual(store.getSnapshot().cart, []);
  } finally {
    stop();
  }
});

test("회원 세션은 회원 카트만 조회·변경하고 브라우저의 찜과 비회원 카트를 보존한다", async () => {
  const { store, calls, shop, clearRemoteMemberCart } = fixture("member");
  await shop.addToCart("product-2", 2);
  const stop = store.subscribe(() => {});
  try {
    await store.initialize();
    assert.deepEqual(store.getSnapshot().cart, []);
    await Promise.all([
      store.addToCart("product-1", 1),
      store.setCartQuantity("product-1", 2),
    ]);
    await store.toggleFavorite("product-1");
    assert.deepEqual(store.getSnapshot().cart, [
      { productId: "product-1", quantity: 2 },
    ]);
    assert.deepEqual(shop.getSnapshot().cart, [
      { productId: "product-2", quantity: 2 },
    ]);
    assert.deepEqual(shop.getSnapshot().favorites, ["product-1"]);
    assert.deepEqual(calls, [
      "session",
      "getCart",
      "addCartItem",
      "setCartQuantity",
    ]);

    const changed = new Promise<void>((resolve) => {
      const unsubscribe = store.subscribe(() => {
        if (!store.getSnapshot().cart.length) {
          unsubscribe();
          resolve();
        }
      });
    });
    clearRemoteMemberCart();
    await changed;
    assert.deepEqual(store.getSnapshot().cart, []);
    assert.equal(calls.at(-1), "getCart");
  } finally {
    stop();
  }
});

test("세션 실패와 정상 빈 카트를 구별하고 초기화를 다시 시도한다", async () => {
  const { store, setInitializationError } = fixture("guest");
  assert.equal(store.getSnapshot().status, "loading");
  setInitializationError(true);
  await assert.rejects(store.initialize(), /세션 조회 실패/);
  assert.equal(store.getSnapshot().status, "error");
  assert.equal(store.getSnapshot().error, "세션 조회 실패");
  setInitializationError(false);
  await store.initialize();
  assert.equal(store.getSnapshot().status, "ready");
  assert.deepEqual(store.getSnapshot().cart, []);
  assert.equal(store.getSnapshot().error, "");
});

test("다른 탭의 회원 카트를 다시 읽다가 실패하면 오류를 알리고 재시도로 복구한다", async () => {
  const { store, setFailMemberRead, clearRemoteMemberCart } = fixture("member");
  const stop = store.subscribe(() => {});
  try {
    await store.initialize();
    await store.addToCart("product-1", 1);
    setFailMemberRead(true);
    const failed = new Promise<void>((resolve) => {
      const unsubscribe = store.subscribe(() => {
        if (store.getSnapshot().status === "error") {
          unsubscribe();
          resolve();
        }
      });
    });
    clearRemoteMemberCart();
    await failed;
    assert.equal(store.getSnapshot().error, "회원 카트 조회 실패");
    assert.deepEqual(store.getSnapshot().cart, [
      { productId: "product-1", quantity: 1 },
    ]);
    setFailMemberRead(false);
    await store.initialize();
    assert.equal(store.getSnapshot().error, "");
    assert.deepEqual(store.getSnapshot().cart, []);
  } finally {
    stop();
  }
});

test("로컬 회원 카트 결제는 저장된 재고와 회원 카트만 한 번 차감한다", async () => {
  let saved: ShopState | null = null;
  const persistence = {
    load: () => saved,
    save: (state: ShopState) => {
      saved = state;
    },
  };
  const openShop = () =>
    createShopApi({ seed: seedProducts, storage: persistence });
  const session = { kind: "member" as const, canManageProducts: true };
  const shop = openShop();
  const provider = createLocalProvider({ shop, session });
  const store = createVisitorStore({
    getSession: provider.api.getSession,
    memberCart: provider.api,
    getStorage: () => provider.guestStorage,
    subscribeMemberCart: provider.subscribeMemberCart,
  });
  await shop.addToCart("product-1", 3);
  const stop = store.subscribe(() => {});
  try {
    await store.initialize();
    await store.addToCart("product-1", 2);
    const order = await provider.api.createOrder({
      requestKey: "member-checkout",
      source: "cart",
      items: store.getSnapshot().cart,
      delivery: { recipient: "유진", phone: "010-0000-0000", address: "서울" },
    });
    const stock = shop.getSnapshot().products[0].stock;
    const cleared = new Promise<void>((resolve) => {
      const unsubscribe = store.subscribe(() => {
        if (store.getSnapshot().cart.length === 0) {
          unsubscribe();
          resolve();
        }
      });
    });
    const paid = await provider.api.simulatePayment(order.id, "success");
    await cleared;
    assert.equal(paid.status, "paid");
    await provider.api.simulatePayment(order.id, "success");
    assert.equal(shop.getSnapshot().products[0].stock, stock - 2);
    assert.deepEqual(shop.getSnapshot().cart, [
      { productId: "product-1", quantity: 3 },
    ]);
    const reopened = createLocalProvider({ shop: openShop(), session });
    assert.deepEqual(await reopened.api.getCart(), []);
    assert.deepEqual(await reopened.api.getOrderResult(order.id), paid);
  } finally {
    stop();
  }
});
