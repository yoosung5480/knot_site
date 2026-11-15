import { useCart } from "../../hooks/useCart";
import { CartView } from "./CartView";
import { useDialog } from "../dialog/useDialog";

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
