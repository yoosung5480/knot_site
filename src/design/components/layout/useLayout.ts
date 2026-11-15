import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { BRAND } from "../../config/brand";
import type { LayoutData } from "../../../behavior/contracts";
import { useDialog } from "../dialog/useDialog";

export function useLayout(data: LayoutData) {
  const [cartOpen, setCartOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const infoRef = useDialog(infoOpen);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${BRAND.name} · ${BRAND.subtitle}`;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", BRAND.description);
  }, [pathname]);

  return {
    cartOpen,
    infoOpen,
    infoRef,
    cartCount: data.cartCount,
    favoriteCount: data.favoriteCount,
    storageNotice: data.storageNotice,
    focusContent: () => {
      const main = document.getElementById("main-content");
      main?.focus();
      main?.scrollIntoView({ block: "start" });
    },
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    openInfo: () => setInfoOpen(true),
    closeInfo: () => setInfoOpen(false),
  };
}
export type LayoutModel = ReturnType<typeof useLayout>;
