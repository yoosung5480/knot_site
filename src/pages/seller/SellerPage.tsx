import { useLocation, useParams } from "react-router";
import { useSeller } from "./useSeller";
import { SellerView } from "./SellerView";

function Seller() {
  const model = useSeller();
  return <SellerView model={model} />;
}

export function SellerPage() {
  const { id } = useParams();
  const { key } = useLocation();
  return <Seller key={`${id ?? "new"}:${key}`} />;
}
