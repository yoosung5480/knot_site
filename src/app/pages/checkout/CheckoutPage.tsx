import { useLocation } from "react-router";
import {
  useCheckout,
  useOrderResult,
} from "../../../behavior/controllers/useCheckout";
import {
  CheckoutView,
  OrderResultView,
} from "../../../design/pages/checkout/CheckoutView";

function Checkout() {
  const model = useCheckout();
  return <CheckoutView model={model} />;
}

export function CheckoutPage() {
  const { search } = useLocation();
  return <Checkout key={search} />;
}

export function OrderResultPage() {
  const model = useOrderResult();
  return <OrderResultView model={model} />;
}
