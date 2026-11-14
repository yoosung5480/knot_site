import { useLayout } from "./useLayout";
import { StoreLayoutView } from "./StoreLayoutView";

export function StoreLayout() {
  const model = useLayout();
  return <StoreLayoutView model={model} />;
}
