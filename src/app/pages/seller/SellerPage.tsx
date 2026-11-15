import { useLocation, useParams } from "react-router";
import { useSeller } from "../../../behavior/controllers/useSeller";
import { SellerView } from "../../../design/pages/seller/SellerView";

function Seller() {
  const model = useSeller();
  return <SellerView model={model} />;
}

export function SellerPage() {
  const { id } = useParams();
  const { key } = useLocation();
  return <Seller key={`${id ?? "new"}:${key}`} />;
}
