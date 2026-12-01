import { HashRouter, Route, Routes } from "react-router";


import { StoreLayout } from "../shared/ui/layout/StoreLayout";
import { LandingPage } from "../pages/landing";
import { ProductDetailPage } from "../pages/product-detail";
import { SellerPage } from "../pages/seller";
import { CheckoutPage } from "../pages/checkout";
import { OrderResultPage } from "../pages/order-result";
import { NotFoundPage } from "../pages/not-found";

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
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
