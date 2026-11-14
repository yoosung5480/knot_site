import { Link } from "react-router";
import { BRAND } from "../../config/brand";
import { assetUrl, formatWon } from "../../lib/format";
import type { ProductDetailModel } from "./useProductDetail";
import styles from "./ProductDetail.module.css";
import controls from "../../styles/Controls.module.css";

export function ProductDetailView({ model }: { model: ProductDetailModel }) {
  const product = model.product;
  if (!product)
    return (
      <div className={controls.empty}>
        <h1>작품을 찾을 수 없어요.</h1>
        <Link className={controls.button} to="/">
          작품 둘러보기
        </Link>
      </div>
    );

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        ← 작품 둘러보기
      </Link>
      {product.hidden && (
        <p className={controls.message}>
          판매자 미리보기 · 현재 매장에서 숨긴 작품입니다.
        </p>
      )}
      <section className={styles.overview}>
        <div className={styles.picture}>
          <img src={assetUrl(product.image)} alt={product.name} />
          <p>정성을 엮어 만드는, 단 하나의 결</p>
        </div>
        <div>
          <p className={controls.eyebrow}>
            {BRAND.name} · {product.category}
          </p>
          <h1 className={styles.title}>{product.name}</h1>
          <p className={styles.summary}>{product.summary}</p>
          <p className={styles.price}>{formatWon(product.price)}</p>
          <dl className={styles.spec}>
            <dt>만드는 사람</dt>
            <dd>{BRAND.name} · 수작업 제작</dd>
            <dt>재료</dt>
            <dd>{product.material || "상세 설명 참고"}</dd>
            <dt>크기</dt>
            <dd>{product.size || "상세 설명 참고"}</dd>
            <dt>배송</dt>
            <dd>{product.shipping} · 배송비 3,000원</dd>
          </dl>
          <div className={styles.options}>
            <label className={controls.field}>
              수량 · 남은 재고 {product.stock}개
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
            <button
              type="button"
              className={controls.button}
              aria-pressed={model.favorite}
              onClick={model.toggleFavorite}
              disabled={product.hidden}
            >
              {model.favorite ? "★ 찜한 작품" : "☆ 작품 찜하기"}
            </button>
          </div>
          {model.message && (
            <p className={controls.message} role="status">
              {model.message}
            </p>
          )}
        </div>
      </section>
      <article className={styles.story}>
        <p className={controls.eyebrow}>작품에 담은 이야기</p>
        <h2>천천히 엮은 마음 하나.</h2>
        {product.blocks.map((block) =>
          block.type === "text" ? (
            <p key={block.id} className={styles.paragraph}>
              {block.content}
            </p>
          ) : (
            block.content && (
              <img
                key={block.id}
                className={styles.storyImage}
                src={assetUrl(block.content)}
                alt={`${product.name} 상세 사진`}
                loading="lazy"
              />
            )
          ),
        )}
        <section className={styles.care}>
          <h3>오래 예쁘게 사용하려면</h3>
          <p>{product.care || "물과 강한 마찰을 피해주세요."}</p>
          <p>수작업 특성상 크기와 모양에 작은 차이가 있을 수 있어요.</p>
        </section>
      </article>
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
    </div>
  );
}
