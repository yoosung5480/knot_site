import { Carousel } from "../../components/carousel/Carousel";
import { ProductCardView } from "../../components/product-card/ProductCardView";
import type { LandingModel } from "../../../behavior/contracts";
import styles from "./Landing.module.css";
import controls from "../../styles/Controls.module.css";

export function LandingView({ model }: { model: LandingModel }) {
  return (
    <>
      <Carousel />
      
      {model.showNotice && (
        <p className={controls.message} role="status">
          작품은 천천히 감상하시고, 구매가 궁금하시면 각 작품의 ‘금액 보기’를
          선택해 주세요. 배송 안내는 작품의 구매 정보에서 확인할 수 있습니다.
        </p>
      )}
      <section
        id="works"
        className={styles.catalog}
        aria-labelledby="catalog-title"
      >
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>정담은청의 작품들</p>
            <h2 id="catalog-title">
              {model.favoritesOnly
                ? "마음에 담아둔 작품"
                : "손끝의 시간을 전시합니다"}
            </h2>
          </div>
          <label className={styles.favoritesFilter}>
            <input
              type="checkbox"
              checked={model.favoritesOnly}
              onChange={(event) =>
                model.changeFilter("favorites", event.target.checked ? "1" : "")
              }
            />
            찜한 작품만 보기
          </label>
        </div>
        <div className={styles.filterBar}>
          <div className={styles.categories} aria-label="작품 종류">
            {["전체", ...model.categories].map((category) => (
              <button
                type="button"
                key={category}
                className={
                  category === model.category
                    ? styles.selected
                    : styles.category
                }
                aria-pressed={category === model.category}
                onClick={() => model.changeFilter("category", category)}
              >
                {category}
              </button>
            ))}
          </div>
          <details
            className={styles.filterDetails}
            open={Boolean(
              model.color || model.maximumPrice || model.availableOnly,
            )}
          >
            <summary>
              작품 골라보기 <span aria-hidden="true">+</span>
            </summary>
            <div className={styles.filters}>
              <label>
                빛깔
                <select
                  className={controls.input}
                  aria-label="색상 필터"
                  value={model.color}
                  onChange={(event) =>
                    model.changeFilter("color", event.target.value)
                  }
                >
                  <option value="">모든 색상</option>
                  {model.colors.map((color) => (
                    <option key={color}>{color}</option>
                  ))}
                </select>
              </label>
              <label>
                금액 범위
                <select
                  className={controls.input}
                  aria-label="가격 필터"
                  value={model.maximumPrice}
                  onChange={(event) =>
                    model.changeFilter("price", event.target.value)
                  }
                >
                  <option value="">모든 가격</option>
                  <option value="30000">3만원 이하</option>
                  <option value="50000">5만원 이하</option>
                </select>
              </label>
              <label className={styles.checkFilter}>
                <input
                  type="checkbox"
                  checked={model.availableOnly}
                  onChange={(event) =>
                    model.changeFilter("stock", event.target.checked ? "1" : "")
                  }
                />
                구매 가능한 작품만
              </label>
              <button
                type="button"
                className={styles.reset}
                onClick={model.resetFilters}
              >
                필터 초기화
              </button>
            </div>
          </details>
        </div>
        {model.message && (
          <p className={controls.message} role="status">
            {model.message}
          </p>
        )}
        <div className={styles.grid}>
          {model.products.map((product) => (
            <ProductCardView
              key={product.id}
              product={product}
              favorite={model.favorites.includes(product.id)}
              priceVisible={model.revealedPriceIds.includes(product.id)}
              onPriceVisibilityChange={model.setPriceVisible}
              onFavorite={model.toggleFavorite}
              onAddToCart={model.addToCart}
            />
          ))}
        </div>
        {model.products.length === 0 && (
          <div className={controls.empty}>
            <p>
              {model.favoritesOnly
                ? "아직 마음에 담아둔 작품이 없어요. 작품의 하트를 눌러 모아보세요."
                : "이 조건의 작품은 아직 전시되지 않았어요."}
            </p>
            <button className={controls.button} onClick={model.resetFilters}>
              전체 작품 감상하기
            </button>
          </div>
        )}
      </section>
    </>
  );
}
