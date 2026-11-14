import { Link } from "react-router";
import { BRAND } from "../../config/brand";
import { CATEGORIES, COLORS } from "../../domain/types";
import type { Category, Color } from "../../domain/types";
import { assetUrl, formatWon } from "../../lib/format";
import { DescriptionEditorView } from "./DescriptionEditorView";
import type { SellerModel } from "./useSeller";
import styles from "./Seller.module.css";
import controls from "../../styles/Controls.module.css";

export function SellerView({ model }: { model: SellerModel }) {
  if (model.isMissing)
    return (
      <div className={controls.empty}>
        <h1>수정할 작품을 찾을 수 없어요.</h1>
        <Link to="/admin/products">새 작품 등록</Link>
      </div>
    );

  return (
    <>
      <div className={styles.heading}>
        <div>
          <p className={controls.eyebrow}>{BRAND.name} · 공방 관리</p>
          <h1>
            {model.savedId
              ? "작품의 이야기를 다듬어 주세요."
              : "새로운 작품을 소개해 주세요."}
          </h1>
          <p>사진과 이야기를 차례로 담으면, 하나의 작품 페이지가 됩니다.</p>
        </div>
        <Link className={controls.button} to="/">
          매장으로 돌아가기 ↗
        </Link>
      </div>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <Link className={styles.newLink} to="/admin/products">
            ＋ 새 작품 등록
          </Link>
          <h2>
            등록한 작품 <small>{model.products.length}</small>
          </h2>
          <ul>
            {model.products.map((product) => (
              <li key={product.id}>
                <Link to={`/admin/products/${product.id}/edit`}>
                  {product.name}
                  <small>
                    {product.hidden ? "숨김" : "공개"} · 재고 {product.stock}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
          <p className={controls.help}>로그인 생략 · 판매자 체험 화면</p>
        </aside>
        <div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void model.save();
            }}
          >
            <fieldset className={styles.formFields} disabled={model.saving}>
              {model.message && (
                <p className={controls.message} role="status">
                  {model.message}
                </p>
              )}
              {model.savedId && (
                <p className={styles.savedLink}>
                  <Link to={`/products/${model.savedId}?preview=1`}>
                    저장한 작품 상세페이지 보기 ↗
                  </Link>
                </p>
              )}
              <div className={styles.columns}>
                <div>
                  <section className={styles.panel}>
                    <h2>01　기본 정보</h2>
                    <label className={controls.field}>
                      작품 이름 *
                      <input
                        className={controls.input}
                        required
                        maxLength={80}
                        value={model.form.name}
                        placeholder="예: 붉은 인연, 생쪽매듭"
                        onChange={(event) =>
                          model.updateField("name", event.target.value)
                        }
                      />
                    </label>
                    <div className={controls.row}>
                      <label className={controls.field}>
                        카테고리
                        <select
                          className={controls.input}
                          value={model.form.category}
                          onChange={(event) =>
                            model.updateField(
                              "category",
                              event.target.value as Category,
                            )
                          }
                        >
                          {CATEGORIES.map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                      </label>
                      <label className={controls.field}>
                        대표 색상
                        <select
                          className={controls.input}
                          value={model.form.color}
                          onChange={(event) =>
                            model.updateField(
                              "color",
                              event.target.value as Color,
                            )
                          }
                        >
                          {COLORS.map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className={controls.field}>
                      한 줄 소개
                      <input
                        className={controls.input}
                        value={model.form.summary}
                        onChange={(event) =>
                          model.updateField("summary", event.target.value)
                        }
                        placeholder="작품의 매력을 짧게 소개해 주세요."
                      />
                    </label>
                    <div className={controls.row}>
                      <label className={controls.field}>
                        판매 가격 (원) *
                        <input
                          className={controls.input}
                          type="number"
                          min={1}
                          max={100000000}
                          step={1}
                          required
                          value={
                            Number.isNaN(model.form.price)
                              ? ""
                              : model.form.price
                          }
                          onChange={(event) =>
                            model.updateField(
                              "price",
                              event.target.valueAsNumber,
                            )
                          }
                        />
                      </label>
                      <label className={controls.field}>
                        재고 수량 *
                        <input
                          className={controls.input}
                          type="number"
                          min={0}
                          max={100000}
                          step={1}
                          required
                          value={
                            Number.isNaN(model.form.stock)
                              ? ""
                              : model.form.stock
                          }
                          onChange={(event) =>
                            model.updateField(
                              "stock",
                              event.target.valueAsNumber,
                            )
                          }
                        />
                      </label>
                    </div>
                  </section>
                  <DescriptionEditorView model={model} />
                </div>
                <div>
                  <section className={styles.panel}>
                    <h2>대표 이미지 *</h2>
                    <div className={styles.upload}>
                      {model.form.image ? (
                        <img
                          src={assetUrl(model.form.image)}
                          alt="대표 이미지 미리보기"
                        />
                      ) : (
                        <p>
                          <span>＋</span>
                          <br />
                          작품이 잘 보이는 사진 한 장
                        </p>
                      )}
                      <input
                        className={styles.fileInput}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label="대표 이미지 선택"
                        disabled={model.imageTasks > 0}
                        onChange={(event) =>
                          model.uploadImage(event.target.files?.[0])
                        }
                      />
                    </div>
                    <p className={controls.help}>
                      JPG·PNG·WebP, 10MB 이하. 사진은 저장하기 전에 자동으로
                      줄여요.
                    </p>
                    <button
                      type="button"
                      className={controls.button}
                      onClick={model.useExample}
                    >
                      매듭 예시 이미지 사용
                    </button>
                    {model.imageTasks > 0 && (
                      <p role="status">사진을 준비하고 있어요…</p>
                    )}
                  </section>
                  <section className={styles.panel}>
                    <h2>03　상품·배송 정보</h2>
                    <label className={controls.field}>
                      재료
                      <input
                        className={controls.input}
                        value={model.form.material}
                        onChange={(event) =>
                          model.updateField("material", event.target.value)
                        }
                      />
                    </label>
                    <label className={controls.field}>
                      크기
                      <input
                        className={controls.input}
                        value={model.form.size}
                        onChange={(event) =>
                          model.updateField("size", event.target.value)
                        }
                      />
                    </label>
                    <label className={controls.field}>
                      출고 안내
                      <input
                        className={controls.input}
                        value={model.form.shipping}
                        onChange={(event) =>
                          model.updateField("shipping", event.target.value)
                        }
                      />
                    </label>
                    <label className={controls.field}>
                      관리 방법
                      <textarea
                        className={controls.input}
                        value={model.form.care}
                        onChange={(event) =>
                          model.updateField("care", event.target.value)
                        }
                      />
                    </label>
                    <label className={controls.help}>
                      <input
                        type="checkbox"
                        checked={model.form.hidden}
                        onChange={(event) =>
                          model.updateField("hidden", event.target.checked)
                        }
                      />{" "}
                      매장에서 숨기기
                    </label>
                  </section>
                  <button
                    type="submit"
                    className={controls.primary}
                    disabled={model.saving || model.imageTasks > 0}
                  >
                    {model.saving
                      ? "저장하는 중…"
                      : model.savedId
                        ? "변경사항 저장하기"
                        : "작품 등록하기 ↗"}
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
          <section className={styles.panel}>
            <h2>주문 내역</h2>
            {model.orders.length === 0 ? (
              <p className={controls.help}>
                모의결제를 진행하면 이곳에 주문이 표시됩니다.
              </p>
            ) : (
              <ul className={styles.orders}>
                {model.orders.map((order) => (
                  <li key={order.id}>
                    <Link to={`/orders/${order.id}`}>
                      <strong>{order.delivery.recipient}</strong> ·{" "}
                      {order.items.map((item) => item.name).join(", ")}
                      <small>
                        {formatWon(order.total)} ·{" "}
                        {order.status === "paid"
                          ? "결제 완료"
                          : order.status === "failed"
                            ? "결제 실패"
                            : order.status === "cancelled"
                              ? "결제 취소"
                              : "결제 대기"}
                      </small>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
