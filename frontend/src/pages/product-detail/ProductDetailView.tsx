import { Link } from "react-router";
import { BRAND } from "../../shared/ui/config/brand";
import { assetUrl, formatWon } from "../../shared/ui/lib/format";
import type { ProductDetailModel } from "./types";
import { StoryView } from "../../shared/ui/story/StoryView";
import styles from "./ProductDetail.module.css";
import controls from "../../shared/ui/styles/Controls.module.css";

export function ProductDetailView({ model }: { model: ProductDetailModel }) {
  const product = model.product;
  if (!product)
    return (
      <div className={controls.empty}>
        <h1>작품을 찾을 수 없어요.</h1>
        <Link className={controls.button} to="/">
          전시로 돌아가기
        </Link>
      </div>
    );

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        ← 전시로 돌아가기
      </Link>
      {product.hidden && (
        <p className={controls.message}>
          판매자 미리보기 · 현재 전시에서 숨긴 작품입니다.
        </p>
      )}
      <section className={styles.overview}>
        <figure className={styles.picture}>
          <img
            src={assetUrl(product.image)}
            alt={product.name}
            fetchPriority="high"
          />
          <figcaption>{BRAND.name}의 손끝에서 완성된 작품</figcaption>
        </figure>
        <div className={styles.artLabel}>
          <p className={styles.eyebrow}>
            {product.category} <span aria-hidden="true">·</span> {product.color}
          </p>
          <h1 className={styles.title}>{product.name}</h1>
          <p className={styles.summary}>{product.summary}</p>
          <div className={styles.artist}>
            <span>만드는 사람</span>
            <p>
              {BRAND.name} <small>수작업 매듭 공방</small>
            </p>
          </div>
          <p className={styles.invitation}>
            조금 더 가까이, 천천히 살펴보세요.
            <br />
            작품 아래에 이 매듭의 이야기가 이어집니다.
          </p>
          <button
            type="button"
            className={styles.favorite}
            aria-pressed={model.favorite}
            onClick={model.toggleFavorite}
            disabled={product.hidden}
          >
            <span aria-hidden="true">{model.favorite ? "♥" : "♡"}</span>
            {model.favorite ? "마음에 담아둔 작품" : "마음에 담아두기"}
          </button>
          <div className={styles.priceGate}>
            <label>
              <input
                type="checkbox"
                checked={model.priceVisible}
                onChange={(event) =>
                  model.setPriceVisible(event.target.checked)
                }
              />
              금액과 구매 정보 보기
            </label>
            {!model.priceVisible && <p>감상은 편안하게, 구매는 원하실 때.</p>}
          </div>
          {model.priceVisible && (
            <div className={styles.purchasePanel}>
              <p className={styles.price}>{formatWon(product.price)}</p>
              <dl className={styles.spec}>
                <dt>재료</dt>
                <dd>{product.material || "작품 이야기 참고"}</dd>
                <dt>크기</dt>
                <dd>{product.size || "작품 이야기 참고"}</dd>
                <dt>배송</dt>
                <dd>{product.shipping} · 배송비 3,000원</dd>
              </dl>
              <label className={styles.quantity}>
                구매 수량 <span>남은 재고 {product.stock}개</span>
                <input
                  className={controls.input}
                  type="number"
                  min="1"
                  max={product.stock}
                  step="1"
                  value={Number.isNaN(model.quantity) ? "" : model.quantity}
                  onChange={(event) =>
                    model.setQuantity(event.target.valueAsNumber)
                  }
                />
              </label>
              <div className={styles.purchaseButtons}>
                <button
                  type="button"
                  className={controls.button}
                  disabled={!model.canBuy}
                  onClick={model.addToCart}
                >
                  장바구니에 담기
                </button>
                <button
                  type="button"
                  className={controls.primary}
                  disabled={!model.canBuy}
                  onClick={model.buyNow}
                >
                  {product.stock === 0 ? "지금은 감상만 가능해요" : "구매하기"}
                </button>
              </div>
            </div>
          )}
          {model.message && (
            <p className={controls.message} role="status">
              {model.message}
            </p>
          )}
        </div>
      </section>
      <article className={styles.story}>
        <div className={styles.storyHeading}>
          <p className={styles.eyebrow}>작품에 담은 이야기</p>
          <h2>천천히 엮은 마음 하나.</h2>
        </div>
        <StoryView
          pages={model.storyPages}
          activePage={model.storyPageIndex}
          onPageChange={model.setStoryPageIndex}
          title={product.name}
        />
        <section className={styles.care}>
          <h3>오래 곁에 두는 방법</h3>
          <p>{product.care || "물과 강한 마찰을 피해주세요."}</p>
          <p>손으로 완성하는 작품이라, 저마다 조금씩 다른 표정을 지닙니다.</p>
        </section>
      </article>
      {model.priceVisible && (
        <aside className={styles.buyBar} aria-label="작품 구매">
          <div className={styles.buyInner}>
            <div className={styles.total}>
              <small>선택한 작품 금액</small>
              <strong>{formatWon(model.total)}</strong>
            </div>
            <button
              type="button"
              className={controls.button}
              disabled={!model.canBuy}
              onClick={model.addToCart}
            >
              장바구니 담기
            </button>
            <button
              type="button"
              className={controls.primary}
              disabled={!model.canBuy}
              onClick={model.buyNow}
            >
              {product.stock === 0 ? "품절" : "구매하기"}
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
