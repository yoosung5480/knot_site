import { Link, Outlet } from "react-router";
import { BRAND } from "../../config/brand";
import type { ReactNode } from "react";
import { DialogView } from "../dialog/DialogView";
import type { LayoutModel } from "./useLayout";
import styles from "./StoreLayout.module.css";
import controls from "../../styles/Controls.module.css";

export function StoreLayoutView({
  model,
  cart,
}: {
  model: LayoutModel;
  cart: ReactNode;
}) {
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
            <Link to="/">전시 둘러보기</Link>
            <Link to="/?favorites=1">
              마음에 담은 작품{" "}
              {model.favoriteCount > 0 && (
                <span className={styles.badge}>{model.favoriteCount}</span>
              )}
            </Link>
            <button type="button" onClick={model.openCart}>
              장바구니{" "}
              {model.cartCount > 0 && (
                <span className={styles.badge}>{model.cartCount}</span>
              )}
            </button>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.main}>
        {model.storageNotice && (
          <p className={controls.message} role="status">
            {model.storageNotice}
          </p>
        )}
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerIdentity}>
          <Link to="/" className={styles.footerBrand}>
            {BRAND.name}
          </Link>
          <p>{BRAND.description}</p>
          <span className={styles.signature}>
            한 올 한 올, 마음을 엮는 시간.
          </span>
        </div>
        <div className={styles.footerLinks}>
          <button type="button" onClick={model.openInfo}>
            공방·배송 안내 ↗
          </button>
          <Link to="/admin/products">작품 관리 ↗</Link>
          <small>
            찜과 장바구니는 로그인 없이
            <br />이 브라우저에 보관됩니다.
          </small>
        </div>
      </footer>
      {cart}
      <DialogView
        title={`${BRAND.name} 공방 안내`}
        dialogRef={model.infoRef}
        onClose={model.closeInfo}
      >
        <p>{BRAND.description}</p>
        <p>
          마음에 드는 작품의 ‘금액 보기’를 선택하면 구매 정보를 확인할 수
          있습니다. 장바구니에서는 선택한 작품과 금액을 함께 확인해 주세요.
        </p>
        <p>
          배송비는 주문당 3,000원이며 출고 예정은 작품의 구매 정보에 안내합니다.
        </p>
        <p className={controls.help}>
          현재 온라인 주문은 모의결제로, 실제 청구가 이루어지지 않습니다.
          찜·장바구니는 현재 브라우저에 저장되며 다른 기기와 공유되지 않습니다.
        </p>
      </DialogView>
    </>
  );
}
