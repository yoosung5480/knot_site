/** 페이지의 데이터·콜백 계약. Hook·View 구현에 의존하지 않습니다. */
import type { Product, DescriptionBlock } from "../../shared/domain/types";
export type { DescriptionBlock } from "../../shared/domain/types";

export interface ProductDetailModel {
  product: Product | undefined;
  quantity: number;
  message: string;
  favorite: boolean;
  total: number;
  canBuy: boolean;
  priceVisible: boolean;
  setPriceVisible(visible: boolean): void;
  storyPages: DescriptionBlock[][];
  storyPageIndex: number;
  setStoryPageIndex(index: number): void;
  setQuantity(quantity: number): void;
  addToCart(): void;
  toggleFavorite(): void;
  buyNow(): void;
}
