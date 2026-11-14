import { useRef, useState } from "react";
import { useParams } from "react-router";
import type { DescriptionBlock, ProductInput } from "../../domain/types";
import { shopApi } from "../../api/shopApi";
import { useShop } from "../../state/useShop";
import { readImage } from "../../lib/readImage";
import { errorMessage } from "../../lib/format";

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

export function useSeller() {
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
  const savingLock = useRef(false);
  const isMissing = Boolean(id && !original);

  function updateField<Key extends keyof ProductInput>(
    key: Key,
    value: ProductInput[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function addBlock(type: DescriptionBlock["type"]) {
    setForm((current) => ({
      ...current,
      blocks: [
        ...current.blocks,
        { id: crypto.randomUUID(), type, content: "" },
      ],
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
    setForm((current) => ({
      ...current,
      blocks: current.blocks.filter((block) => block.id !== blockId),
    }));
  }

  function moveBlock(blockId: string, direction: -1 | 1) {
    setForm((current) => {
      const blocks = [...current.blocks];
      const index = blocks.findIndex((block) => block.id === blockId);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= blocks.length)
        return current;
      [blocks[index], blocks[nextIndex]] = [blocks[nextIndex], blocks[index]];
      return { ...current, blocks };
    });
  }

  async function uploadImage(file: File | undefined, blockId?: string) {
    if (!file) return;
    setImageTasks((count) => count + 1);
    setMessage("");
    try {
      const image = await readImage(file);
      if (blockId) updateBlock(blockId, image);
      else updateField("image", image);
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setImageTasks((count) => count - 1);
    }
  }

  async function save() {
    if (savingLock.current || imageTasks > 0) return;
    savingLock.current = true;
    setSaving(true);
    setMessage("");
    try {
      const cleaned = {
        ...form,
        blocks: form.blocks.filter((block) => block.content.trim()),
      };
      const product = await shopApi.saveProduct(cleaned, savedId);
      setSavedId(product.id);
      setMessage(
        "작품을 저장했습니다. 아래 링크에서 상세페이지를 확인해 주세요.",
      );
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return {
    form,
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
    uploadImage,
    save,
    useExample: () => updateField("image", "images/knot-1.svg"),
  };
}
export type SellerModel = ReturnType<typeof useSeller>;
