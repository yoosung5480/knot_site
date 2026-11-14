import { Link, Outlet } from "react-router";
import { BRAND } from "../../config/brand";
import { Cart } from "../cart/Cart";
import { DialogView } from "../dialog/DialogView";
import type { LayoutModel } from "./useLayout";
import styles from "./StoreLayout.module.css";
import controls from "../../styles/Controls.module.css";

export function StoreLayoutView({ model }: { model: LayoutModel }) {
  return (
    <>
      <a
        href="#main-content"
        className={styles.skip}
        onClick={(event) => {
          event.preventDefault();
          model.focusContent();
        }}
      >
        본문으로 바로가기
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            {BRAND.name}
            <span>{BRAND.subtitle}</span>
          </Link>
          <nav aria-label="주 메뉴" className={styles.nav}>
            <Link to="/">작품 둘러보기</Link>
            <Link to="/?favorites=1">
              ☆ 찜 <span>{model.favoriteCount}</span>
            </Link>
            <button type="button" onClick={model.openCart}>
              장바구니 <span>{model.cartCount}</span>
            </button>
            <Link to="/admin/products">판매자 입장 ↗</Link>
          </nav>
        </div>
      </header>


      <main id="main-content" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>


      <footer className={styles.footer}>
        <div>
          <Link to="/" className={styles.footerBrand}>
            {BRAND.name}
          </Link>
          <p>{BRAND.description}</p>
        </div>
        <div>
          <button type="button" onClick={model.openInfo}>
            공방·배송 안내 ↗
          </button>
          <p>한 사람의 손으로, 하나씩 정성껏.</p>
          <small>체험용 매장 · 예시 이미지·가격 · 실제 결제 없음</small>
        </div>
      </footer>
      
      <Cart open={model.cartOpen} onClose={model.closeCart} />
      <DialogView
        title={`${BRAND.name} 공방 안내`}
        dialogRef={model.infoRef}
        onClose={model.closeInfo}
      >
        <p>{BRAND.description}</p>
        <p>
          현재 배송비는 주문당 3,000원, 출고 예정은 3~5일로 설정한 예시입니다.
          실제 운영 전 판매 조건과 문의 정보를 확정해 주세요.
        </p>
        <p className={controls.help}>
          상품과 주문은 현재 브라우저에만 저장되는 시제품입니다.
        </p>
      </DialogView>
    </>
  );
}
