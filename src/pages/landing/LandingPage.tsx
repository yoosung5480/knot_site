import { useLanding } from "./useLanding";
import { LandingView } from "./LandingView";

export function LandingPage() {
  const model = useLanding();
  return <LandingView model={model} />;
}
