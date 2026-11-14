import { Link } from "react-router";
import type { Product } from "../../domain/types";
import { assetUrl, formatWon } from "../../lib/format";
import styles from "./ProductCard.module.css";

interface Props {
  product: Product;
  favorite: boolean;
  onFavorite: (id: string) => void;
  onAddToCart: (id: string) => void;
}

export function ProductCardView({
  product,
  favorite,
  onFavorite,
  onAddToCart,
}: Props) {
  return (
    <article className={styles.card}>
      <div className={styles.picture}>
        <Link
          to={`/products/${product.id}`}
          aria-label={`${product.name} 상세 보기`}
        >
          <img
            src={assetUrl(product.image)}
            alt={product.name}
            loading="lazy"
          />
          <span className={styles.tag}>
            {product.stock > 0 ? "손으로 엮은 작품" : "품절"}
          </span>
        </Link>
        <button
          type="button"
          className={styles.favorite}
          aria-label={`${product.name} 찜`}
          aria-pressed={favorite}
          onClick={() => onFavorite(product.id)}
        >
          {favorite ? "★" : "☆"}
        </button>
      </div>
      <div className={styles.info}>
        <Link to={`/products/${product.id}`}>
          <small>
            {product.category} · {product.color}
          </small>
          <h3>{product.name}</h3>
          <p>{formatWon(product.price)}</p>
        </Link>
        <button
          type="button"
          className={styles.add}
          disabled={product.stock === 0}
          onClick={() => onAddToCart(product.id)}
        >
          {product.stock > 0 ? "담기 ＋" : "품절"}
        </button>
      </div>
    </article>
  );
}
