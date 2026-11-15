import { useLayout } from "../../design/components/layout/useLayout";
import { StoreLayoutView } from "../../design/components/layout/StoreLayoutView";
import { useLayoutData } from "../../behavior/controllers/useLayoutData";
import { Cart } from "./Cart";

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
