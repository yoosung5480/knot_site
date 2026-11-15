import { useLanding } from "../../../behavior/controllers/useLanding";
import { LandingView } from "../../../design/pages/landing/LandingView";

export function LandingPage() {
  const model = useLanding();
  return <LandingView model={model} />;
}
