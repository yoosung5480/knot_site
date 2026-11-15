import { useSeller, useSellerKey } from "./useSeller";
import { SellerView } from "./SellerView";

function Seller() {
  const model = useSeller();
  return <SellerView model={model} />;
}

export function SellerPage() {
  const key = useSellerKey();
  return <Seller key={key} />;
}
