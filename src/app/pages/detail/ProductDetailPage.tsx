import { useParams } from "react-router";
import { useProductDetail } from "../../../behavior/controllers/useProductDetail";
import { ProductDetailView } from "../../../design/pages/detail/ProductDetailView";

function ProductDetail() {
  const model = useProductDetail();
  return <ProductDetailView model={model} />;
}

export function ProductDetailPage() {
  const { id } = useParams();
  return <ProductDetail key={id} />;
}
