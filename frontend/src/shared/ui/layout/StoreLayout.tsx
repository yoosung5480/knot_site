import { useLayout } from "./useLayout";
import { StoreLayoutView } from "./StoreLayoutView";
import { useLayoutData } from "../../hooks/useLayoutData";
import { Cart } from "../cart/Cart";

export function StoreLayout() {
  const data = useLayoutData();
  const model = useLayout(data);
  return (
    <StoreLayoutView
      model={model}
      cart={<Cart open={model.cartOpen} onClose={model.closeCart} />}
    />
  );
}
