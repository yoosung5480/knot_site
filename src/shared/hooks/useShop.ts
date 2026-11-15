import { useSyncExternalStore } from "react";
import { shopApi } from "../api/shopApi";

// 페이지 이동 후에도 같은 상품·장바구니·찜·주문 상태를 사용합니다.
export function useShop() {
  return useSyncExternalStore(shopApi.subscribe, shopApi.getSnapshot);
}
