import { useCart } from "../../behavior/controllers/useCart";
import { CartView } from "../../design/components/cart/CartView";
import { useDialog } from "../../design/components/dialog/useDialog";

export function Cart({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const model = useCart(onClose);
  const dialogRef = useDialog(open);
  return <CartView model={model} dialogRef={dialogRef} />;
}
