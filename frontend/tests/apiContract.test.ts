import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { product } from "./helpers/fixtures.ts";
import { createShopApi } from "../src/shared/api/createShopApi.ts";
import { createLocalProvider } from "../src/shared/api/localAdapter.ts";

const spec = new URL(
  "../리펙토링할_아키텍쳐/API_JSON_입출력_명세서.md",
  import.meta.url,
);
const markdown = await readFile(spec, "utf8");
interface Example {
  file: string;
  input: ReturnType<typeof JSON.parse>;
  output: ReturnType<typeof JSON.parse>;
  failure?: { name: string; message: string };
}
const examples = new Map<string, Example>();

function jsonBlock(section: string) {
  const block = /```json\n([\s\S]*?)\n```/.exec(section);
  return block ? JSON.parse(block[1]) : undefined;
}

for (const match of markdown.matchAll(
  /^### `(\w+)`\n([\s\S]*?)(?=^##|$(?![\s\S]))/gm,
)) {
  const [, name, section] = match;
  const implementation = /\[구현 파일\]\(([^)]+\.ts)(?:#[^)]*)?\)/.exec(
    section,
  );
  assert(implementation, name + " 구현 링크");
  const [input, output] = section.split("**입력**")[1].split("**성공 출력**");
  examples.set(name, {
    file: new URL(implementation[1], spec).href,
    input: jsonBlock(input),
    output: jsonBlock(output),
    failure: jsonBlock(section.split("**실패**")[1]),
  });
}

test("명세의 JSON, 함수 인덱스, 상세 항목과 7개 모듈의 실제 export가 일치한다", async () => {
  for (const block of markdown.matchAll(/```json\n([\s\S]*?)\n```/g))
    JSON.parse(block[1]);
  const index = [
    ...markdown.matchAll(
      /^\| `([^|]+\.ts)` \| `(\w+)` [^\n]*\[상세\]\(#([\w-]+)\)/gm,
    ),
  ];
  assert.equal(index.length, 16);
  assert.deepEqual(
    index.map(([, , name]) => name).sort(),
    [...examples.keys()].sort(),
  );
  const modules = Map.groupBy(index, ([, file]) => file);
  assert.equal(modules.size, 7);
  for (const [file, rows] of modules) {
    const href = new URL("../src/" + file, import.meta.url).href;
    const api = await import(href);
    assert.deepEqual(
      Object.keys(api).sort(),
      rows.map(([, , name]) => name).sort(),
      file,
    );
    for (const [, , name, anchor] of rows) {
      assert.equal(examples.get(name)?.file, href);
      assert.equal(anchor, name.toLowerCase());
      assert.equal(typeof api[name], "function");
    }
  }
});

test("명세의 입력으로 로컬 API를 실행하면 같은 작품·견적·주문·결제 JSON을 받는다", async (t) => {
  const saved = new Map([
    [
      "knot-shop-v1",
      JSON.stringify({
        products: [product],
        orders: [],
        cart: [{ productId: product.id, quantity: 1 }],
        favorites: [],
      }),
    ],
  ]);
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });

  const example = (name: string) => {
    const data = examples.get(name);
    assert(data, name);
    return data;
  };
  const shop = createShopApi({
    seed: [product],
    storage: { load: () => null, save() {} },
  });
  const member = createLocalProvider({
    shop,
    session: { kind: "member", canManageProducts: true },
  });
  // 회원 카트 세 함수만 회원 세션 어댑터를 주입한다. 나머지는 문서의 실제 모듈로 진입한다.
  const api = Object.fromEntries(
    await Promise.all(
      [...examples].map(async ([name, { file }]) => {
        const business = await import(file);
        return [
          name,
          ["getCart", "addCartItem", "setCartQuantity"].includes(name)
            ? member.api[name as "getCart" | "addCartItem" | "setCartQuantity"]
            : business[name],
        ];
      }),
    ),
  );
  async function verify(name: string, ...args: unknown[]) {
    const value = await api[name](...args);
    assert.deepEqual(value, example(name).output, name);
  }
  const input = (name: string) => example(name).input;
  const create = input("createOrder");
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse(example("createOrder").output.createdAt),
  });
  t.mock.method(crypto, "randomUUID", () => example("createProduct").output.id);

  await verify("getSession");
  await verify("listPublicProducts");
  await verify("listSellerProducts");
  await verify("getPublicProduct", input("getPublicProduct"));
  await verify("getCartProductSummaries", input("getCartProductSummaries"));
  const add = input("addCartItem");
  await verify("addCartItem", add.productId, add.quantity);
  await verify("getCart");
  const set = input("setCartQuantity");
  await verify("setCartQuantity", set.productId, set.quantity);
  await verify("getQuote", input("getQuote"));
  await verify("createOrder", create);
  await verify("createOrder", create);
  const pay = input("simulatePayment");
  await verify("simulatePayment", pay.orderId, pay.outcome);
  await verify("simulatePayment", pay.orderId, pay.outcome);
  await verify("getOrderResult", input("getOrderResult"));
  await verify("listSellerOrders");
  assert.equal(
    (await api.getPublicProduct(product.id)).stock,
    product.stock - 1,
  );
  assert.deepEqual(JSON.parse(saved.get("knot-visitor-v1")!).cart, []);

  await verify("createProduct", input("createProduct"));
  await api.updateProduct(product.id, { ...product, hidden: true });
  await verify("getSellerProduct", input("getSellerProduct"));
  const update = input("updateProduct");
  await verify("updateProduct", update.id, update.input);
  assert.equal(await api.getPublicProduct(update.id), undefined);
});

test("문서의 실패 예시는 거절된 Error의 속성과 일치하고, 부재 조회는 undefined로 이행한다", async () => {
  const shop = createShopApi({
    seed: [product],
    storage: { load: () => null, save() {} },
  });
  const guest = createLocalProvider({
    shop,
    session: { kind: "guest", canManageProducts: false },
  }).api;
  const seller = createLocalProvider({
    shop,
    session: { kind: "member", canManageProducts: true },
  }).api;
  const invalidDelivery = { recipient: "", phone: "", address: "" };
  const attempts: Record<string, () => Promise<unknown>> = {
    getCart: () => guest.getCart(),
    addCartItem: () => seller.addCartItem(product.id, product.stock + 1),
    setCartQuantity: () =>
      seller.setCartQuantity(product.id, product.stock + 1),
    getSellerProduct: () => guest.getSellerProduct(product.id),
    listSellerProducts: () => guest.listSellerProducts(),
    listSellerOrders: () => guest.listSellerOrders(),
    createProduct: () => seller.createProduct({ ...product, name: " " }),
    updateProduct: () => seller.updateProduct("absent", product),
    getQuote: () => guest.getQuote([]),
    createOrder: () =>
      guest.createOrder({
        ...examples.get("createOrder")!.input,
        delivery: invalidDelivery,
      }),
    simulatePayment: () => guest.simulatePayment("absent", "success"),
  };
  for (const [name, run] of Object.entries(attempts)) {
    const expected = examples.get(name)?.failure;
    assert(expected, name);
    await assert.rejects(run, (error) => {
      assert(error instanceof Error);
      assert.deepEqual(
        { name: error.name, message: error.message },
        expected,
        name,
      );
      return true;
    });
  }
  assert.equal(await guest.getPublicProduct("absent"), undefined);
  assert.equal(await seller.getSellerProduct("absent"), undefined);
  assert.equal(await guest.getOrderResult("absent"), undefined);
});
