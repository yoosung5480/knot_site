import { useOrderResult } from "./useOrderResult";
import { OrderResultView } from "./OrderResultView";

export function OrderResultPage() {
  const model = useOrderResult();
  return <OrderResultView model={model} />;
}
