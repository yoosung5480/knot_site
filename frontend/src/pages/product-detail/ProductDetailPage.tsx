import { useProductDetail, useProductDetailKey } from "./useProductDetail";
import { ProductDetailView } from "./ProductDetailView";

function ProductDetail() {
  const model = useProductDetail();
  return <ProductDetailView model={model} />;
}

export function ProductDetailPage() {
  const id = useProductDetailKey();
  return <ProductDetail key={id} />;
}
