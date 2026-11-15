import { CATEGORIES, COLORS } from "../../shared/domain/types";
import type { SellerModel } from "./types";
import { useEffect, useRef, useState } from "react";
import { useLocation, useParams } from "react-router";
import type { DescriptionBlock, ProductInput } from "../../shared/domain/types";
import { shopApi } from "../../shared/api/shopApi";
import { useShop } from "../../shared/hooks/useShop";
import { readImage } from "../../shared/lib/readImage";
import { errorMessage } from "../../shared/lib/errorMessage";
import {
  groupStoryPages,
  insertStoryBlocks,
  moveStoryBlock,
  prepareStoryBlocks,
  reorderStoryBlock,
} from "../../shared/lib/story";

function emptyProduct(): ProductInput {
  return {
    name: "",
    category: "노리개",
    color: "빨강",
    price: 42000,
    stock: 1,
    summary: "",
    image: "",
    material: "",
    size: "",
    hidden: false,
    shipping: "결제 후 3~5일 이내 출고",
    care: "물과 강한 마찰을 피해주세요.",
    blocks: [{ id: crypto.randomUUID(), type: "text", content: "" }],
  };
}

export function useSeller(): SellerModel {
  const { id } = useParams();
  const { products, orders } = useShop();
  const original = products.find((product) => product.id === id);
  const [form, setForm] = useState<ProductInput>(
    () => original ?? emptyProduct(),
  );
  const [savedId, setSavedId] = useState<string | undefined>(id);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageTasks, setImageTasks] = useState(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [previewPage, setPreviewPage] = useState(0);
  const savingLock = useRef(false);
  const imageTasksRef = useRef(0);
  const alive = useRef(true);
  const isMissing = Boolean(id && !original);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  function updateField<Key extends keyof ProductInput>(
    key: Key,
    value: ProductInput[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function addBlock(type: DescriptionBlock["type"], index?: number) {
    if (savingLock.current || imageTasksRef.current > 0) return;
    setForm((current) => ({
      ...current,
      blocks: insertStoryBlocks(
        current.blocks,
        [{ id: crypto.randomUUID(), type, content: "" }],
        index,
      ),
    }));
  }

  function updateBlock(blockId: string, content: string) {
    setForm((current) => ({
      ...current,
      blocks: current.blocks.map((block) =>
        block.id === blockId ? { ...block, content } : block,
      ),
    }));
  }

  function removeBlock(blockId: string) {
    if (savingLock.current) return;
    setForm((current) => ({
      ...current,
      blocks: current.blocks.filter((block) => block.id !== blockId),
    }));
  }

  function moveBlock(blockId: string, direction: -1 | 1) {
    if (savingLock.current || imageTasksRef.current > 0) return;
    setForm((current) => ({
      ...current,
      blocks: moveStoryBlock(current.blocks, blockId, direction),
    }));
  }

  function reorderBlock(blockId: string, targetIndex: number) {
    if (savingLock.current || imageTasksRef.current > 0) return;
    setForm((current) => ({
      ...current,
      blocks: reorderStoryBlock(current.blocks, blockId, targetIndex),
    }));
  }

  function setBlockLayout(
    blockId: string,
    layout: Pick<DescriptionBlock, "align" | "width">,
  ) {
    if (savingLock.current) return;
    setForm((current) => ({
      ...current,
      blocks: current.blocks.map((block) =>
        block.id === blockId ? { ...block, ...layout } : block,
      ),
    }));
  }

  function beginImageTask() {
    imageTasksRef.current += 1;
    setImageTasks(imageTasksRef.current);
    setMessage("");
  }

  function finishImageTask() {
    imageTasksRef.current -= 1;
    if (alive.current) setImageTasks(imageTasksRef.current);
  }

  async function insertImages(files: File[], index: number) {
    if (!files.length || savingLock.current || imageTasksRef.current > 0)
      return;
    beginImageTask();
    try {
      // 전부 변환한 뒤 한 번에 추가합니다. 중간 오류로 일부 사진만 삽입되지 않습니다.
      const results = await Promise.allSettled(
        files.map((file) => readImage(file)),
      );
      const failed = results.find((result) => result.status === "rejected");
      if (failed?.status === "rejected") throw failed.reason;
      const images = results.map((result) => {
        if (result.status !== "fulfilled")
          throw new Error("사진을 준비하지 못했습니다.");
        return result.value;
      });
      if (!alive.current) return;
      const additions: DescriptionBlock[] = images.map((content) => ({
        id: crypto.randomUUID(),
        type: "image",
        content,
      }));
      setForm((current) => ({
        ...current,
        blocks: insertStoryBlocks(current.blocks, additions, index),
      }));
      setMessage(
        `${images.length}장의 사진을 이야기에 넣었습니다. 작품 저장을 눌러 보관해 주세요.`,
      );
    } catch (error) {
      if (alive.current) setMessage(errorMessage(error));
    } finally {
      finishImageTask();
    }
  }

  async function uploadImage(file: File | undefined, blockId?: string) {
    if (!file || savingLock.current || imageTasksRef.current > 0) return;
    beginImageTask();
    try {
      const image = await readImage(file);
      if (!alive.current) return;
      if (blockId) updateBlock(blockId, image);
      else updateField("image", image);
    } catch (error) {
      if (alive.current) setMessage(errorMessage(error));
    } finally {
      finishImageTask();
    }
  }

  async function save() {
    if (savingLock.current || imageTasksRef.current > 0) return;
    savingLock.current = true;
    setSaving(true);
    setMessage("");
    try {
      const cleaned = {
        ...form,
        blocks: prepareStoryBlocks(form.blocks),
      };
      const product = await shopApi.saveProduct(cleaned, savedId);
      setSavedId(product.id);
      setMessage(
        "이 브라우저에 작품을 저장했습니다. 아래 링크에서 상세페이지를 확인해 주세요.",
      );
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return {
    editor: {
      draggingId,
      dropIndex,
      preview,
      previewPage,
      setDraggingId,
      setDropIndex,
      togglePreview: () => setPreview((current) => !current),
      setPreviewPage,
    },
    form,
    storyPages: groupStoryPages(form.blocks),
    categories: CATEGORIES,
    colors: COLORS,
    products,
    orders,
    savedId,
    message,
    saving,
    imageTasks,
    isMissing,
    updateField,
    addBlock,
    updateBlock,
    removeBlock,
    moveBlock,
    reorderBlock,
    setBlockLayout,
    insertImages,
    uploadImage,
    save,
    useExample: () => updateField("image", "images/knot-1.svg"),
  };
}

// 새 등록·수정 URL 방문마다 이전 판매자 폼을 분리합니다.
export function useSellerKey(): string {
  const { id } = useParams();
  const { key } = useLocation();
  return `${id ?? "new"}:${key}`;
}
