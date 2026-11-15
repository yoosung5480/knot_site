/** 여러 공통 UI가 함께 사용하는 데이터·콜백 계약. 페이지 타입은 각 페이지가 소유합니다. */
import type { CartLine, Product } from "./domain/types";
export type { Product, DescriptionBlock } from "./domain/types";

export interface CartModel {
  lines: (CartLine & { product: Product; unavailable: boolean })[];
  total: number;
  canOrder: boolean;
  message: string;
  changeQuantity(productId: string, quantity: number): void;
  checkout(): void;
  onClose(): void;
}

export interface LayoutData {
  cartCount: number;
  favoriteCount: number;
  storageNotice: string;
}
