import type { Order } from "../../src/shared/domain/types.ts";
import { seedProducts } from "../../src/shared/data/seedProducts.ts";

export const noop = () => {};
export const product = structuredClone(seedProducts[0]);
export const second = structuredClone(seedProducts[1]);
export const order: Order = {
  id: "order-test",
  items: [
    {
      productId: product.id,
      quantity: 1,
      name: product.name,
      unitPrice: product.price,
    },
  ],
  delivery: {
    recipient: "테스트",
    phone: "010-0000-0000",
    address: "예시 주소",
  },
  subtotal: product.price,
  shippingFee: 3000,
  total: product.price + 3000,
  status: "paid",
  source: "cart",
  createdAt: "2026-11-14T00:00:00Z",
};
