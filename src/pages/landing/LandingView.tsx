import { Carousel } from "../../components/carousel/Carousel";
import { ProductCardView } from "../../components/product-card/ProductCardView";
import { CATEGORIES, COLORS } from "../../domain/types";
import type { LandingModel } from "./useLanding";
import styles from "./Landing.module.css";
import controls from "../../styles/Controls.module.css";

export function LandingView({ model }: { model: LandingModel }) {
  return (
    <>
      <Carousel />
      {model.showNotice && (
        <p className={controls.message} role="status">
          공방 안내: 배송비 3,000원 · 결제 후 3~5일 이내 출고를 기준으로 한
          체험용 매장입니다.
        </p>
      )}

      <section className={styles.catalog} aria-labelledby="catalog-title">
        <div className={styles.heading}>
          <div>
            <p className={controls.eyebrow}>자연의 색, 손끝의 온기</p>
            <h2 id="catalog-title">
              {model.favoritesOnly ? "마음에 담아둔 작품" : "마음을 잇는 매듭"}
            </h2>
          </div>
          <p>한 사람의 손끝에서, 하나씩.</p>
        </div>
        
        <div className={styles.categories} aria-label="상품 카테고리">
          {["전체", ...CATEGORIES].map((category) => (
            <button
              type="button"
              key={category}
              className={
                category === model.category ? styles.selected : styles.category
              }
              aria-pressed={category === model.category}
              onClick={() => model.changeFilter("category", category)}
            >
              {category}
            </button>
          ))}
        </div>


        <div className={styles.filters}>
          <select
            className={controls.input}
            aria-label="색상 필터"
            value={model.color}
            onChange={(event) =>
              model.changeFilter("color", event.target.value)
            }
          >
            <option value="">모든 색상</option>
            {COLORS.map((color) => (
              <option key={color}>{color}</option>
            ))}
          </select>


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


          <label>
            <input
              type="checkbox"
              checked={model.availableOnly}
              onChange={(event) =>
                model.changeFilter("stock", event.target.checked ? "1" : "")
              }
            />{" "}
            구매 가능한 작품만
          </label>


          <button
            type="button"
            className={styles.reset}
            onClick={model.resetFilters}
          >
            초기화 ↺
          </button>

          <span className={styles.count} role="status">
            {model.products.length}개의 작품
          </span>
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
              onFavorite={model.toggleFavorite}
              onAddToCart={model.addToCart}
            />
          ))}
        </div>


        {model.products.length === 0 && (
          <div className={controls.empty}>
            <p>조건에 맞는 작품이 없어요. 필터를 조금 풀어볼까요?</p>
            <button className={controls.button} onClick={model.resetFilters}>
              전체 작품 보기
            </button>
          </div>

          
        )}
      </section>
    </>
  );
}
