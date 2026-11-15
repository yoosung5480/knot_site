import { useNotFound } from "./useNotFound";
import { NotFoundView } from "./NotFoundView";

export function NotFoundPage() {
  const model = useNotFound();
  return <NotFoundView model={model} />;
}
