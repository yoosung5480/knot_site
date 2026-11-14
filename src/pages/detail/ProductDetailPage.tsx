import { useParams } from "react-router";
import { useProductDetail } from "./useProductDetail";
import { ProductDetailView } from "./ProductDetailView";

function ProductDetail() {
  const model = useProductDetail();
  return <ProductDetailView model={model} />;
}

export function ProductDetailPage() {
  const { id } = useParams();
  return <ProductDetail key={id} />;
}
