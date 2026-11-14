import { useCart } from "./useCart";
import { CartView } from "./CartView";

export function Cart({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const model = useCart(open, onClose);
  return <CartView model={model} />;
}
