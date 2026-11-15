import { CATEGORIES, COLORS } from "../domain/types.ts";
import { isDescriptionBlock } from "../domain/validation.ts";
import type {
  CartLine,
  DeliveryInfo,
  Order,
  PaymentOutcome,
  Product,
  ProductInput,
  ShopState,
} from "../domain/types.ts";
import type { ShopStorage } from "./storage.ts";

interface OrderInput {
  items: CartLine[];
  delivery: DeliveryInfo;
  source: "cart" | "direct";
}

interface ApiOptions {
  storage: ShopStorage;
  seed: Product[];
  onTrace?: (trace: {
    operation: string;
    request: unknown;
    response: unknown;
  }) => void;
}

const cloneJson = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const makeId = () => crypto.randomUUID();
export const SHIPPING_FEE = 3000;

function assertQuantity(quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("수량은 1 이상의 정수여야 합니다.");
  }
}

function validateProduct(input: ProductInput) {
  if (!input.name.trim()) throw new Error("작품 이름을 입력해 주세요.");
  if (!input.image) throw new Error("대표 이미지를 추가해 주세요.");
  if (
    !Number.isSafeInteger(input.price) ||
    input.price < 1 ||
    input.price > 100_000_000
  ) {
    throw new Error("가격은 1원 이상 1억원 이하의 정수로 입력해 주세요.");
  }
  if (
    !Number.isSafeInteger(input.stock) ||
    input.stock < 0 ||
    input.stock > 100_000
  ) {
    throw new Error("재고는 0~100,000 사이의 정수로 입력해 주세요.");
  }
  if (!CATEGORIES.includes(input.category) || !COLORS.includes(input.color)) {
    throw new Error("카테고리와 색상을 확인해 주세요.");
  }
  if (
    !Array.isArray(input.blocks) ||
    !input.blocks.every(isDescriptionBlock) ||
    new Set(input.blocks.map((block) => block.id)).size !== input.blocks.length
  ) {
    throw new Error("작품 이야기의 글·사진·배치 정보를 확인해 주세요.");
  }
}

/**
 * 브라우저 안에서 실행하는 모의 API입니다.
 * 모든 요청/응답은 JSON 직렬화를 통과합니다. 서버 연결 시 이 경계만 교체합니다.
 * 한 번의 변경은 저장이 성공한 뒤에만 화면에 공개합니다.
 */
export function createShopApi({ storage, seed, onTrace }: ApiOptions) {
  const initialState = (): ShopState => ({
    products: cloneJson(seed),
    favorites: [],
    cart: [],
    orders: [],
  });
  let lastLoaded = storage.load();
  let state: ShopState = lastLoaded ?? initialState();
  let storageNotice = storage.getNotice?.() ?? "";
  const listeners = new Set<() => void>();
  let stopStorage: (() => void) | undefined;

  function synchronize() {
    const loaded = storage.load();
    const notice = storage.getNotice?.() ?? "";
    if (loaded === lastLoaded && notice === storageNotice) return;
    lastLoaded = loaded;
    storageNotice = notice;
    state = loaded ? { ...loaded } : initialState();
    listeners.forEach((notify) => notify());
  }

  function commit(next: ShopState) {
    storage.save(next, state);
    lastLoaded = next;
    storageNotice = storage.getNotice?.() ?? "";
    state = next;
    listeners.forEach((notify) => notify());
  }

  async function request<Input, Output>(
    operation: string,
    input: Input,
    handler: (payload: Input) => Output,
  ): Promise<Output> {
    // 다른 탭에서 확정한 변경을 요청 전에 읽어 오래된 상태로 덮어쓰지 않습니다.
    if (storage.subscribe) synchronize();
    const payload = cloneJson(input);
    const response = cloneJson(handler(payload));
    onTrace?.({ operation, request: payload, response });
    return response;
  }

  function findAvailableProduct(productId: string) {
    const product = state.products.find((item) => item.id === productId);
    if (!product || product.hidden)
      throw new Error("현재 구매할 수 없는 작품입니다.");
    return product;
  }

  function checkedLines(items: CartLine[]) {
    if (!items.length) throw new Error("주문할 작품을 선택해 주세요.");
    const quantities = new Map<string, number>();
    items.forEach(({ productId, quantity }) => {
      assertQuantity(quantity);
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
    });
    return [...quantities].map(([productId, quantity]) => {
      const product = findAvailableProduct(productId);
      if (product.stock < quantity)
        throw new Error(`${product.name}: 남은 재고를 확인해 주세요.`);
      return {
        productId,
        quantity,
        name: product.name,
        unitPrice: product.price,
      };
    });
  }

  return {
    getSnapshot: () => state,
    getStorageNotice: () => storage.getNotice?.() ?? "",
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!stopStorage && storage.subscribe) {
        stopStorage = storage.subscribe(synchronize);
        synchronize();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stopStorage?.();
          stopStorage = undefined;
        }
      };
    },
    listProducts() {
      return request("products.list", {}, () =>
        state.products.filter((item) => !item.hidden),
      );
    },
    saveProduct(input: ProductInput, id?: string) {
      return request(
        "products.save",
        { input, id: id ?? null },
        ({ input, id }) => {
          validateProduct(input);
          if (id && !state.products.some((item) => item.id === id)) {
            throw new Error("수정할 작품을 찾을 수 없습니다.");
          }
          const product: Product = {
            ...input,
            name: input.name.trim(),
            id: id ?? makeId(),
          };
          const products = id
            ? state.products.map((item) => (item.id === id ? product : item))
            : [product, ...state.products];
          const favorites = product.hidden
            ? state.favorites.filter((favoriteId) => favoriteId !== product.id)
            : state.favorites;
          commit({ ...state, products, favorites });
          return product;
        },
      );
    },
    toggleFavorite(productId: string) {
      return request("favorites.toggle", { productId }, ({ productId }) => {
        findAvailableProduct(productId);
        const favorites = state.favorites.includes(productId)
          ? state.favorites.filter((id) => id !== productId)
          : [...state.favorites, productId];
        commit({ ...state, favorites });
        return favorites;
      });
    },
    addToCart(productId: string, quantity = 1) {
      return request(
        "cart.add",
        { productId, quantity },
        ({ productId, quantity }) => {
          assertQuantity(quantity);
          const product = findAvailableProduct(productId);
          const current = state.cart.find(
            (item) => item.productId === productId,
          );
          const nextQuantity = (current?.quantity ?? 0) + quantity;
          if (nextQuantity > product.stock)
            throw new Error("장바구니 수량이 남은 재고를 초과합니다.");
          const cart = current
            ? state.cart.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: nextQuantity }
                  : item,
              )
            : [...state.cart, { productId, quantity }];
          commit({ ...state, cart });
          return cart;
        },
      );
    },
    setCartQuantity(productId: string, quantity: number) {
      return request(
        "cart.quantity",
        { productId, quantity },
        ({ productId, quantity }) => {
          if (quantity !== 0) {
            assertQuantity(quantity);
            const product = findAvailableProduct(productId);
            if (quantity > product.stock)
              throw new Error("남은 재고를 초과했습니다.");
          }
          const cart =
            quantity === 0
              ? state.cart.filter((item) => item.productId !== productId)
              : state.cart.map((item) =>
                  item.productId === productId ? { ...item, quantity } : item,
                );
          commit({ ...state, cart });
          return cart;
        },
      );
    },
    createOrder(input: OrderInput) {
      return request("orders.create", input, (input) => {
        const { recipient, address, phone } = input.delivery;
        if (!recipient.trim() || !address.trim() || !phone.trim()) {
          throw new Error("받는 분, 연락처, 주소를 모두 입력해 주세요.");
        }
        const items = checkedLines(input.items);
        const subtotal = items.reduce(
          (sum, item) => sum + item.unitPrice * item.quantity,
          0,
        );
        const order: Order = {
          id: makeId(),
          items,
          delivery: input.delivery,
          subtotal,
          shippingFee: SHIPPING_FEE,
          total: subtotal + SHIPPING_FEE,
          status: "pending",
          source: input.source,
          createdAt: new Date().toISOString(),
        };
        commit({ ...state, orders: [order, ...state.orders] });
        return order;
      });
    },
    payOrder(orderId: string, outcome: PaymentOutcome) {
      return request(
        "payments.simulate",
        { orderId, outcome },
        ({ orderId, outcome }) => {
          const order = state.orders.find((item) => item.id === orderId);
          if (!order) throw new Error("주문을 찾을 수 없습니다.");
          // 중복 클릭이나 같은 요청 재전송으로 재고가 두 번 줄어들지 않습니다.
          if (order.status !== "pending") return order;
          const status =
            outcome === "success"
              ? "paid"
              : outcome === "failure"
                ? "failed"
                : "cancelled";
          const nextOrder: Order = { ...order, status };
          let products = state.products;
          let cart = state.cart;
          if (status === "paid") {
            checkedLines(order.items);
            products = state.products.map((product) => {
              const purchased = order.items.find(
                (item) => item.productId === product.id,
              );
              return purchased
                ? { ...product, stock: product.stock - purchased.quantity }
                : product;
            });
            if (order.source === "cart") {
              cart = state.cart
                .map((line) => {
                  const purchased = order.items.find(
                    (item) => item.productId === line.productId,
                  );
                  return {
                    ...line,
                    quantity: Math.max(
                      0,
                      line.quantity - (purchased?.quantity ?? 0),
                    ),
                  };
                })
                .filter((line) => line.quantity > 0);
            }
          }
          commit({
            ...state,
            products,
            cart,
            orders: state.orders.map((item) =>
              item.id === order.id ? nextOrder : item,
            ),
          });
          return nextOrder;
        },
      );
    },
  };
}
