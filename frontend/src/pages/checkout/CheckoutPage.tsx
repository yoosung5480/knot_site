import { useCheckout, useCheckoutKey } from "./useCheckout";
import { CheckoutView } from "./CheckoutView";

function Checkout() {
  const model = useCheckout();
  return <CheckoutView model={model} />;
}

export function CheckoutPage() {
  const key = useCheckoutKey();
  return <Checkout key={key} />;
}
