import { Link } from "react-router";
import type { Product } from "../../../behavior/contracts";
import { assetUrl, formatWon } from "../../lib/format";
import styles from "./ProductCard.module.css";

interface Props {
  product: Product;
  favorite: boolean;
  priceVisible: boolean;
  onFavorite: (id: string) => void;
  onAddToCart: (id: string) => void;
  onPriceVisibilityChange: (id: string, visible: boolean) => void;
}

export function ProductCardView({
  product,
  favorite,
  priceVisible,
  onFavorite,
  onAddToCart,
  onPriceVisibilityChange,
}: Props) {
  return (
    <article className={styles.card}>
      <div className={styles.picture}>
        <Link
          to={`/products/${product.id}`}
          aria-label={`${product.name} 작품 감상하기`}
        >
          <img
            src={assetUrl(product.image)}
            alt={product.name}
            loading="lazy"
          />
        </Link>
        <button
          type="button"
          className={styles.favorite}
          aria-label={`${product.name} 찜`}
          aria-pressed={favorite}
          onClick={() => onFavorite(product.id)}
        >
          <span aria-hidden="true">{favorite ? "♥" : "♡"}</span>
        </button>
      </div>
      <div className={styles.info}>
        <div className={styles.label}>
          <span>{product.category}</span>
          <span>{product.color}</span>
        </div>
        <Link to={`/products/${product.id}`} className={styles.titleLink}>
          <h3>{product.name}</h3>
          <p className={styles.summary}>{product.summary}</p>
        </Link>
        <div className={styles.actions}>
          <label className={styles.priceToggle}>
            <input
              type="checkbox"
              checked={priceVisible}
              onChange={(event) =>
                onPriceVisibilityChange(product.id, event.target.checked)
              }
              aria-label={`${product.name} 금액 보기`}
            />
            금액 보기
          </label>
          <Link to={`/products/${product.id}`} className={styles.viewLink}>
            이야기 읽기 <span aria-hidden="true">↗</span>
          </Link>
        </div>
        {priceVisible && (
          <div className={styles.purchase}>
            <span className={styles.price}>{formatWon(product.price)}</span>
            <button
              type="button"
              className={styles.add}
              disabled={product.stock === 0}
              onClick={() => onAddToCart(product.id)}
            >
              {product.stock > 0
                ? "장바구니에 담기 +"
                : "지금은 감상만 가능해요"}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
