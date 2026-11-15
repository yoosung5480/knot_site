/** 페이지의 데이터·콜백 계약. Hook·View 구현에 의존하지 않습니다. */
import type {
  CartLine,
  Product,
  DeliveryInfo,
  PaymentOutcome,
} from "../../shared/domain/types";
export type { PaymentOutcome } from "../../shared/domain/types";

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
