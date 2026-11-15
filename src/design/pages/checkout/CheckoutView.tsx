import { Link } from "react-router";
import type { PaymentOutcome } from "../../../behavior/contracts";
import { formatWon } from "../../lib/format";
import type {
  CheckoutModel,
  OrderResultModel,
} from "../../../behavior/contracts";
import styles from "./Checkout.module.css";
import controls from "../../styles/Controls.module.css";

export function CheckoutView({ model }: { model: CheckoutModel }) {
  return (
    <div className={styles.page}>
      <p className={controls.eyebrow}>마음을 전하는 마지막 단계</p>
      <h1>주문서</h1>
      <p className={controls.help}>
        체험용 주문입니다. 예시 배송정보를 입력해 주세요. 실제 결제는 이루어지지
        않습니다.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void model.submit();
        }}
      >
        <fieldset className={styles.fields} disabled={model.busy}>
          <div className={styles.columns}>
            <section className={styles.panel}>
              <h2>받으실 곳</h2>
              <label className={controls.field}>
                받는 분
                <input
                  className={controls.input}
                  required
                  maxLength={50}
                  value={model.delivery.recipient}
                  placeholder="예: 홍길동"
                  onChange={(event) =>
                    model.updateDelivery("recipient", event.target.value)
                  }
                />
              </label>
              <label className={controls.field}>
                연락처
                <input
                  className={controls.input}
                  required
                  type="tel"
                  maxLength={30}
                  value={model.delivery.phone}
                  placeholder="예: 010-0000-0000"
                  onChange={(event) =>
                    model.updateDelivery("phone", event.target.value)
                  }
                />
              </label>
              <label className={controls.field}>
                주소
                <input
                  className={controls.input}
                  required
                  maxLength={200}
                  value={model.delivery.address}
                  placeholder="예: 부산시 예시로 1"
                  onChange={(event) =>
                    model.updateDelivery("address", event.target.value)
                  }
                />
              </label>
              <label className={controls.field}>
                모의결제 결과
                <select
                  className={controls.input}
                  value={model.outcome}
                  onChange={(event) =>
                    model.setOutcome(event.target.value as PaymentOutcome)
                  }
                >
                  <option value="success">성공</option>
                  <option value="failure">실패</option>
                  <option value="cancel">취소</option>
                </select>
              </label>
            </section>
            <section className={styles.panel}>
              <h2>주문할 작품</h2>
              {model.lines.map((line) => (
                <div className={styles.line} key={line.productId}>
                  <span>
                    {line.product?.name ?? "삭제된 작품"}
                    <small>{line.quantity}개</small>
                  </span>
                  <strong>
                    {formatWon((line.product?.price ?? 0) * line.quantity)}
                  </strong>
                </div>
              ))}
              <div className={styles.line}>
                <span>배송비</span>
                <span>{formatWon(model.shippingFee)}</span>
              </div>
              <div className={styles.total}>
                <span>결제 금액</span>
                <strong>{formatWon(model.total)}</strong>
              </div>
              {!model.canSubmit && (
                <p className={styles.error}>
                  작품의 판매 상태와 수량을 확인해 주세요.{" "}
                  <Link to="/">매장으로 이동</Link>
                </p>
              )}
              {model.error && (
                <p className={styles.error} role="alert">
                  {model.error}
                </p>
              )}
              <button
                className={controls.primary}
                type="submit"
                disabled={model.busy || !model.canSubmit}
              >
                {model.busy ? "처리하는 중…" : "모의결제 진행"}
              </button>
            </section>
          </div>
        </fieldset>
      </form>
    </div>
  );
}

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
