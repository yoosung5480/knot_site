import { useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import type { DeliveryInfo, PaymentOutcome } from "../../domain/types";
import { useShop } from "../../state/useShop";
import { shopApi } from "../../api/shopApi";
import { SHIPPING_FEE } from "../../api/createShopApi";
import { errorMessage } from "../../lib/format";

export function useCheckout() {
  const { products, cart } = useShop();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const directProductId = params.get("product");
  const [delivery, setDelivery] = useState<DeliveryInfo>({
    recipient: "",
    phone: "",
    address: "",
  });
  const [outcome, setOutcome] = useState<PaymentOutcome>("success");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const pendingOrderId = useRef<string | null>(null);
  const items = directProductId
    ? [
        {
          productId: directProductId,
          quantity: Number(params.get("quantity") ?? 1),
        },
      ]
    : cart;
  const lines = items.map((line) => ({
    ...line,
    product: products.find((product) => product.id === line.productId),
  }));
  const canSubmit =
    lines.length > 0 &&
    lines.every(
      ({ product, quantity }) =>
        product &&
        !product.hidden &&
        Number.isInteger(quantity) &&
        quantity > 0 &&
        quantity <= product.stock,
    );
  const subtotal = lines.reduce(
    (sum, line) => sum + (line.product?.price ?? 0) * line.quantity,
    0,
  );
  const total = Number.isFinite(subtotal) ? subtotal + SHIPPING_FEE : 0;

  function updateDelivery(key: keyof DeliveryInfo, value: string) {
    setDelivery((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    if (submitting.current || !canSubmit) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      // 결제 요청만 실패한 경우 이미 만들어진 주문으로 다시 요청합니다.
      if (!pendingOrderId.current) {
        const order = await shopApi.createOrder({
          items,
          delivery,
          source: directProductId ? "direct" : "cart",
        });
        pendingOrderId.current = order.id;
      }
      const result = await shopApi.payOrder(pendingOrderId.current, outcome);
      navigate(`/orders/${result.id}`, { replace: true });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return {
    lines,
    total,
    subtotal,
    shippingFee: SHIPPING_FEE,
    canSubmit,
    delivery,
    outcome,
    busy,
    error,
    updateDelivery,
    setOutcome,
    submit,
  };
}
export type CheckoutModel = ReturnType<typeof useCheckout>;

export function useOrderResult() {
  const { id } = useParams();
  const { orders } = useShop();
  const order = orders.find((item) => item.id === id);
  const titles = {
    paid: "마음을 담은 주문이 완료됐어요.",
    failed: "모의결제가 실패했어요.",
    cancelled: "모의결제를 취소했어요.",
    pending: "결제를 기다리고 있어요.",
  };
  return {
    order,
    title: order ? titles[order.status] : "주문을 찾을 수 없어요.",
  };
}
export type OrderResultModel = ReturnType<typeof useOrderResult>;
