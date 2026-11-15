import type { LayoutData } from "../contracts";
import { useShop } from "../state/useShop";
import { shopApi } from "../api/shopApi";

/** 헤더에 전달할 데이터. 창 열림·포커스·스크롤은 디자인에서 관리합니다. */
export function useLayoutData(): LayoutData {
  const { cart, favorites } = useShop();
  return {
    cartCount: cart.reduce((count, line) => count + line.quantity, 0),
    favoriteCount: favorites.length,
    storageNotice: shopApi.getStorageNotice(),
  };
}
