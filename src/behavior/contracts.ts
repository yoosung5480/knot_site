/**
 * 인간 개발자가 관리하는 기능 → 디자인 데이터·콜백 계약.
 * 디자인에서는 이 파일을 import type으로만 참조합니다.
 * DOM/React 이벤트와 훅 구현에 의존하지 않습니다.
 */
import type {
  CartLine,
  Category,
  Color,
  DeliveryInfo,
  DescriptionBlock,
  Order,
  PaymentOutcome,
  Product,
  ProductInput,
} from "./domain/types";

export type {
  Category,
  Color,
  DescriptionBlock,
  PaymentOutcome,
  Product,
} from "./domain/types";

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

export interface SellerModel {
  form: ProductInput;
  storyPages: DescriptionBlock[][];
  products: Product[];
  orders: Order[];
  categories: readonly Category[];
  colors: readonly Color[];
  savedId: string | undefined;
  message: string;
  saving: boolean;
  imageTasks: number;
  isMissing: boolean;
  updateField<Key extends keyof ProductInput>(
    key: Key,
    value: ProductInput[Key],
  ): void;
  addBlock(type: DescriptionBlock["type"], index?: number): void;
  updateBlock(blockId: string, content: string): void;
  removeBlock(blockId: string): void;
  moveBlock(blockId: string, direction: -1 | 1): void;
  reorderBlock(blockId: string, targetIndex: number): void;
  setBlockLayout(
    blockId: string,
    layout: Pick<DescriptionBlock, "align" | "width">,
  ): void;
  insertImages(files: File[], index: number): Promise<void>;
  uploadImage(file: File | undefined, blockId?: string): Promise<void>;
  save(): Promise<void>;
  useExample(): void;
}

export interface CheckoutLine extends CartLine {
  product: Product | undefined;
}

export interface CheckoutModel {
  lines: CheckoutLine[];
  total: number;
  subtotal: number;
  shippingFee: number;
  canSubmit: boolean;
  delivery: DeliveryInfo;
  outcome: PaymentOutcome;
  busy: boolean;
  error: string;
  updateDelivery(key: keyof DeliveryInfo, value: string): void;
  setOutcome(outcome: PaymentOutcome): void;
  submit(): Promise<void>;
}

export interface OrderResultModel {
  order: Order | undefined;
  title: string;
}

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
