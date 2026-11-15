/** 페이지의 데이터·콜백 계약. Hook·View 구현에 의존하지 않습니다. */
import type { Product, Category, Color } from "../../shared/domain/types";
export type { Category, Color } from "../../shared/domain/types";

export interface LandingModel {
  products: Product[];
  favorites: string[];
  categories: readonly Category[];
  colors: readonly Color[];
  category: string;
  color: string;
  maximumPrice: string;
  availableOnly: boolean;
  favoritesOnly: boolean;
  showNotice: boolean;
  message: string;
  revealedPriceIds: string[];
  setPriceVisible(productId: string, visible: boolean): void;
  changeFilter(name: string, value: string): void;
  addToCart(id: string): void;
  toggleFavorite(id: string): void;
  resetFilters(): void;
}
