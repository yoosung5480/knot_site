import type { ShopState } from "../domain/types.ts";

export interface ShopStorage {
  load(): ShopState | null;
  save(state: ShopState): void;
}

// 브랜드 표시를 바꿔도 저장 데이터가 사라지지 않도록 고정된 키를 사용합니다.
const STORAGE_KEY = "knot-shop-v1";

export function createBrowserStorage(): ShopStorage {
  return {
    load() {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;

      try {
        const value = JSON.parse(raw) as ShopState;
        if (
          !Array.isArray(value.products) ||
          !Array.isArray(value.orders) ||
          !Array.isArray(value.cart) ||
          !Array.isArray(value.favorites)
        ) {
          throw new Error("Invalid saved data");
        }
        return value;
      } catch {
        throw new Error(
          "저장 데이터 형식이 올바르지 않습니다. 브라우저의 사이트 데이터를 확인해 주세요.",
        );
      }
    },
    save(state) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        throw new Error(
          "브라우저 저장 공간이 부족합니다. 이번 작품의 사진 수와 크기를 줄여 다시 시도해 주세요. 저장되지 않았습니다.",
        );
      }
    },
  };
}
