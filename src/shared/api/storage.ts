import type { CartLine, Product, ShopState } from "../domain/types.ts";
import { isStoredOrder, isStoredProduct } from "../domain/validation.ts";

export interface ShopStorage {
  load(): ShopState | null;
  save(state: ShopState, previous?: ShopState): void;
  subscribe?(listener: () => void): () => void;
  getNotice?(): string;
}

// 기존 작품·주문 데이터는 유지하고, 비회원 목록만 작게 분리합니다.
export const SHOP_STORAGE_KEY = "knot-shop-v1";
export const VISITOR_STORAGE_KEY = "knot-visitor-v1";
interface VisitorState {
  version: 1;
  favorites: string[];
  cart: CartLine[];
}

function readVisitor(raw: string): VisitorState {
  const value = JSON.parse(raw) as Partial<VisitorState>;
  if (
    !value ||
    value.version !== 1 ||
    !Array.isArray(value.favorites) ||
    !value.favorites.every((id) => typeof id === "string" && id.length > 0) ||
    !Array.isArray(value.cart) ||
    !value.cart.every(
      (line) =>
        line &&
        typeof line.productId === "string" &&
        line.productId.length > 0 &&
        Number.isSafeInteger(line.quantity) &&
        line.quantity > 0,
    ) ||
    new Set(value.cart.map((line) => line.productId)).size !== value.cart.length
  )
    throw new Error("Invalid visitor data");
  return {
    version: 1,
    favorites: [...new Set(value.favorites)],
    cart: value.cart,
  };
}

export function createBrowserStorage(seed: Product[] = []): ShopStorage {
  let notice = "";
  let catalogNotice = "";
  let invalidCatalog = false;
  let cachedRaw: string | null | undefined;
  let cachedVisitorRaw: string | null | undefined;
  let cachedState: ShopState | null = null;
  let accessDenied = false;

  return {
    getNotice: () => [notice, catalogNotice].filter(Boolean).join(" "),
    load() {
      let raw: string | null;
      let visitorRaw: string | null;
      try {
        raw = localStorage.getItem(SHOP_STORAGE_KEY);
        visitorRaw = localStorage.getItem(VISITOR_STORAGE_KEY);
      } catch {
        accessDenied = true;
        notice =
          "이 브라우저에서 저장소를 사용할 수 없어 찜·장바구니를 유지할 수 없습니다. 브라우저의 사이트 저장 설정을 확인해 주세요.";
        return cachedState;
      }
      if (accessDenied) {
        accessDenied = false;
        notice = "";
        cachedRaw = undefined;
        cachedVisitorRaw = undefined;
      }
      if (raw === cachedRaw && visitorRaw === cachedVisitorRaw)
        return cachedState;
      let legacy: ShopState | null = null;
      invalidCatalog = false;
      catalogNotice = "";
      if (raw) {
        try {
          legacy = JSON.parse(raw) as ShopState;
          if (
            !legacy ||
            !Array.isArray(legacy.products) ||
            !legacy.products.every(isStoredProduct) ||
            !Array.isArray(legacy.orders) ||
            !legacy.orders.every(isStoredOrder) ||
            !Array.isArray(legacy.cart) ||
            !Array.isArray(legacy.favorites)
          )
            throw new Error("Invalid saved data");
        } catch {
          legacy = null;
          invalidCatalog = true;
          catalogNotice =
            "저장 데이터 형식이 올바르지 않아 기본 전시를 열었습니다. 기존 작품·주문 원본은 보존되어 있습니다. 판매자 저장 전에 데이터를 확인해 주세요.";
        }
      }
      let visitor: VisitorState;
      if (visitorRaw !== null) {
        try {
          visitor = readVisitor(visitorRaw);
          notice = "";
        } catch {
          // 작품·주문과 원본 문자열을 삭제하지 않고 비회원 목록만 복구합니다.
          visitor = { version: 1, favorites: [], cart: [] };
          notice =
            "저장된 찜·장바구니를 읽을 수 없어 빈 목록으로 열었습니다. 작품·주문 데이터는 유지됩니다.";
        }
      } else {
        // 이전 사용자의 찜·장바구니를 다음 저장 시 새 키로 옮깁니다.
        try {
          visitor = readVisitor(
            JSON.stringify({
              version: 1,
              favorites: legacy?.favorites ?? [],
              cart: legacy?.cart ?? [],
            }),
          );
        } catch {
          visitor = { version: 1, favorites: [], cart: [] };
          notice =
            "이전 찜·장바구니 형식을 읽을 수 없어 빈 목록으로 열었습니다. 작품·주문 데이터는 유지됩니다.";
        }
      }
      cachedRaw = raw;
      cachedVisitorRaw = visitorRaw;
      const products = legacy?.products ?? structuredClone(seed);
      const productIds = new Set(products.map((product) => product.id));
      const visibleIds = new Set(
        products
          .filter((product) => !product.hidden)
          .map((product) => product.id),
      );
      const favorites = visitor.favorites.filter((id) => visibleIds.has(id));
      const cart = visitor.cart.filter((line) =>
        productIds.has(line.productId),
      );
      if (
        favorites.length !== visitor.favorites.length ||
        cart.length !== visitor.cart.length
      ) {
        notice = "전시가 종료된 작품을 찜·장바구니 목록에서 정리했습니다.";
      }
      cachedState =
        !raw && visitorRaw === null
          ? null
          : {
              products,
              orders: legacy?.orders ?? [],
              favorites,
              cart,
            };
      return cachedState;
    },
    save(state, previous) {
      const writes: { key: string; value: string; original: string | null }[] =
        [];
      try {
        const originalShop = localStorage.getItem(SHOP_STORAGE_KEY);
        const originalVisitor = localStorage.getItem(VISITOR_STORAGE_KEY);
        const legacy =
          !invalidCatalog && originalVisitor === null && originalShop !== null
            ? (JSON.parse(originalShop) as ShopState)
            : null;
        const migratingLegacy = Boolean(
          legacy && (legacy.favorites.length || legacy.cart.length),
        );
        const catalogChanged =
          !previous ||
          state.products !== previous.products ||
          state.orders !== previous.orders ||
          migratingLegacy;
        if (catalogChanged && invalidCatalog)
          throw new Error("Invalid catalog must not be overwritten");
        if (catalogChanged) {
          writes.push({
            key: SHOP_STORAGE_KEY,
            original: originalShop,
            value: JSON.stringify({
              products: state.products,
              orders: state.orders,
              favorites: [],
              cart: [],
            }),
          });
        }
        const visitorValue = JSON.stringify({
          version: 1,
          favorites: state.favorites,
          cart: state.cart,
        });
        if (visitorValue !== originalVisitor)
          writes.push({
            key: VISITOR_STORAGE_KEY,
            original: originalVisitor,
            value: visitorValue,
          });
        const completed: typeof writes = [];
        try {
          for (const write of writes) {
            localStorage.setItem(write.key, write.value);
            completed.push(write);
          }
        } catch (error) {
          // 두 키가 함께 변경되는 주문에서도 부분 저장을 공개하지 않습니다.
          for (const write of completed.reverse()) {
            try {
              if (write.original === null) localStorage.removeItem(write.key);
              else localStorage.setItem(write.key, write.original);
            } catch {
              notice =
                "저장 중 문제가 생겼습니다. 새로고침 후 저장 내용을 확인해 주세요.";
            }
          }
          throw error;
        }
        cachedRaw = catalogChanged
          ? writes.find((write) => write.key === SHOP_STORAGE_KEY)!.value
          : originalShop;
        cachedVisitorRaw = visitorValue;
        cachedState = state;
        notice = "";
      } catch {
        throw new Error(
          "브라우저에 저장하지 못했습니다. 사이트 저장 설정과 남은 공간을 확인해 주세요. 저장되지 않았습니다.",
        );
      }
    },
    subscribe(listener) {
      if (typeof window === "undefined") return () => {};
      const onStorage = (event: StorageEvent) => {
        if (
          event.key === null ||
          event.key === SHOP_STORAGE_KEY ||
          event.key === VISITOR_STORAGE_KEY
        ) {
          try {
            if (event.storageArea && event.storageArea !== localStorage) return;
          } catch {
            return;
          }
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },
  };
}
