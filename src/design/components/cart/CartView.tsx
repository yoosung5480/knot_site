import type { CartModel } from "../../../behavior/contracts";
import type { RefObject } from "react";
import { DialogView } from "../dialog/DialogView";
import { assetUrl, formatWon } from "../../lib/format";
import styles from "./Cart.module.css";
import controls from "../../styles/Controls.module.css";

export function CartView({
  model,
  dialogRef,
}: {
  model: CartModel;
  dialogRef: RefObject<HTMLDialogElement | null>;
}) {
  return (
    <DialogView title="장바구니" dialogRef={dialogRef} onClose={model.onClose}>
      {model.lines.length === 0 && (
        <p className={controls.empty}>아직 담은 작품이 없어요.</p>
      )}
      {model.lines.map((line) => (
        <article key={line.productId} className={styles.item}>
          <img
            src={assetUrl(line.product.image)}
            alt=""
            className={styles.image}
          />
          <div className={styles.body}>
            <h3>{line.product.name}</h3>
            <p>{formatWon(line.product.price * line.quantity)}</p>
            <div className={styles.quantity}>
              <button
                type="button"
                aria-label={`${line.product.name} 수량 줄이기`}
                onClick={() =>
                  model.changeQuantity(line.productId, line.quantity - 1)
                }
              >
                −
              </button>
              <span>{line.quantity}</span>
              <button
                type="button"
                aria-label={`${line.product.name} 수량 늘리기`}
                onClick={() =>
                  model.changeQuantity(line.productId, line.quantity + 1)
                }
              >
                ＋
              </button>
              <button
                type="button"
                onClick={() => model.changeQuantity(line.productId, 0)}
              >
                삭제
              </button>
            </div>
            {line.unavailable && (
              <p className={styles.warning}>
                재고 또는 판매 상태가 변경되었어요. 수량을 줄이거나 삭제해
                주세요.
              </p>
            )}
          </div>
        </article>
      ))}
      {model.message && (
        <p className={controls.message} role="status">
          {model.message}
        </p>
      )}
      <p className={styles.total}>
        상품 합계 <strong>{formatWon(model.total)}</strong>
      </p>
      <button
        type="button"
        className={controls.primary}
        disabled={!model.canOrder}
        onClick={model.checkout}
      >
        주문서로 이동
      </button>
    </DialogView>
  );
}
