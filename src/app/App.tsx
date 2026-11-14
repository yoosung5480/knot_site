import { HashRouter, Link, Route, Routes } from "react-router";
import { StoreLayout } from "../components/layout/StoreLayout";
import { LandingPage } from "../pages/landing/LandingPage";
import { ProductDetailPage } from "../pages/detail/ProductDetailPage";
import { SellerPage } from "../pages/seller/SellerPage";
import { CheckoutPage, OrderResultPage } from "../pages/checkout/CheckoutPage";

// 정적 호스팅에서도 새로고침 가능한 URL: /#/products/product-1
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="products/:id" element={<ProductDetailPage />} />
          <Route path="admin/products" element={<SellerPage />} />
          <Route path="admin/products/:id/edit" element={<SellerPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders/:id" element={<OrderResultPage />} />
          <Route
            path="*"
            element={
              <section>
                <h1>페이지를 찾을 수 없어요.</h1>
                <Link to="/">작품 둘러보기</Link>
              </section>
            }
          />
        </Route>
      </Routes>
    </HashRouter>
  );
}
