import { CATEGORIES, COLORS } from "./types.ts";
import type { DescriptionBlock, Order, Product } from "./types.ts";

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const amount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export function isDescriptionBlock(value: unknown): value is DescriptionBlock {
  return (
    record(value) &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    ["text", "image", "page-break"].includes(value.type as string) &&
    typeof value.content === "string" &&
    (value.align === undefined ||
      ["left", "center", "right"].includes(value.align as string)) &&
    (value.width === undefined ||
      ["full", "half"].includes(value.width as string))
  );
}

/** localStorage는 사용자가 수정하거나 이전 버전이 남을 수 있으므로 읽기 경계에서 검사합니다. */
export function isStoredProduct(value: unknown): value is Product {
  if (!record(value)) return false;
  const strings = [
    "id",
    "name",
    "summary",
    "image",
    "material",
    "size",
    "shipping",
    "care",
  ];
  return (
    strings.every((key) => typeof value[key] === "string") &&
    Boolean(value.id) &&
    CATEGORIES.some((category) => category === value.category) &&
    COLORS.some((color) => color === value.color) &&
    amount(value.price) &&
    value.price > 0 &&
    amount(value.stock) &&
    typeof value.hidden === "boolean" &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isDescriptionBlock) &&
    new Set(value.blocks.map((block) => block.id)).size === value.blocks.length
  );
}

export function isStoredOrder(value: unknown): value is Order {
  if (!record(value) || !record(value.delivery)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.createdAt === "string" &&
    ["pending", "paid", "failed", "cancelled"].includes(
      value.status as string,
    ) &&
    ["cart", "direct"].includes(value.source as string) &&
    [
      value.delivery.recipient,
      value.delivery.phone,
      value.delivery.address,
    ].every((field) => typeof field === "string") &&
    [value.subtotal, value.shippingFee, value.total].every(amount) &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        record(item) &&
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        amount(item.quantity) &&
        item.quantity > 0 &&
        amount(item.unitPrice),
    )
  );
}
