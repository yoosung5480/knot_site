import type { CheckoutModel } from "./types";
import { useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import type { DeliveryInfo, PaymentOutcome } from "../../shared/domain/types";
import { useShop } from "../../shared/hooks/useShop";
import { shopApi } from "../../shared/api/shopApi";
import { SHIPPING_FEE } from "../../shared/api/createShopApi";
import { errorMessage } from "../../shared/lib/errorMessage";

export function useCheckout(): CheckoutModel {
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

// 주문 URL이 바뀌면 이전 입력·진행 중 주문을 이어받지 않고 폼을 다시 만듭니다.
export function useCheckoutKey(): string {
  return useLocation().search;
}
