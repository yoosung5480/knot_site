import { Link } from "react-router";
import type { OrderResultModel } from "./types";
import { formatWon } from "../../shared/ui/lib/format";
import styles from "./OrderResult.module.css";
import controls from "../../shared/ui/styles/Controls.module.css";

export function OrderResultView({ model }: { model: OrderResultModel }) {
  return (
    <section className={styles.result}>
      <p className={controls.eyebrow}>주문 결과</p>
      <h1>{model.title}</h1>
      {model.order && (
        <>
          <p>주문 번호 · {model.order.id.slice(0, 8)}</p>
          <strong className={styles.resultPrice}>
            {formatWon(model.order.total)}
          </strong>
          <p>
            {model.order.items
              .map((item) => `${item.name} ${item.quantity}개`)
              .join(", ")}
          </p>
          <p className={controls.help}>
            {model.order.status === "paid"
              ? "주문한 수량만큼 재고에 반영했습니다. 실제 청구나 배송은 진행되지 않습니다."
              : "재고는 차감되지 않았습니다."}
          </p>
        </>
      )}
      <Link className={controls.primary} to="/">
        작품 더 둘러보기
      </Link>
      <Link className={controls.button} to="/admin/products">
        판매자 주문 내역
      </Link>
    </section>
  );
}
