import { useNavigate } from "react-router";
import { shopApi } from "../../api/shopApi";
import { useShop } from "../../state/useShop";
import { useFeedback } from "../../state/useFeedback";
import { useDialog } from "../dialog/useDialog";

export function useCart(open: boolean, onClose: () => void) {
  const { cart, products } = useShop();
  const { message, perform } = useFeedback();
  const navigate = useNavigate();
  const dialogRef = useDialog(open);
  const lines = cart.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    return product
      ? [
          {
            ...line,
            product,
            unavailable: product.hidden || product.stock < line.quantity,
          },
        ]
      : [];
  });
  const total = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  );
  const canOrder = lines.length > 0 && lines.every((line) => !line.unavailable);

  function changeQuantity(productId: string, quantity: number) {
    void perform(
      () => shopApi.setCartQuantity(productId, quantity),
      "장바구니를 변경했습니다.",
    );
  }

  function checkout() {
    onClose();
    navigate("/checkout");
  }

  return {
    dialogRef,
    lines,
    total,
    canOrder,
    message,
    changeQuantity,
    checkout,
    onClose,
  };
}
export type CartModel = ReturnType<typeof useCart>;
