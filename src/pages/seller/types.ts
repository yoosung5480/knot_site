/** 페이지의 데이터·콜백 계약. Hook·View 구현에 의존하지 않습니다. */
import type {
  Product,
  ProductInput,
  Order,
  Category,
  Color,
  DescriptionBlock,
} from "../../shared/domain/types";
export type {
  Category,
  Color,
  DescriptionBlock,
} from "../../shared/domain/types";

export interface SellerModel {
  editor: SellerEditorModel;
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

/** 편집 중에만 필요한 표시 상태. 저장되는 작품 데이터와 분리합니다. */
export interface SellerEditorModel {
  draggingId: string | null;
  dropIndex: number | null;
  preview: boolean;
  previewPage: number;
  setDraggingId(id: string | null): void;
  setDropIndex(index: number | null): void;
  togglePreview(): void;
  setPreviewPage(index: number): void;
}
