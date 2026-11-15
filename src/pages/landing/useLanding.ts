import type { LandingModel } from "./types";
import { CATEGORIES, COLORS } from "../../shared/domain/types";
import { useSearchParams } from "react-router";
import { shopApi } from "../../shared/api/shopApi";
import { useShop } from "../../shared/hooks/useShop";
import { useFeedback } from "../../shared/hooks/useFeedback";
import { useState } from "react";

export function useLanding(): LandingModel {
  const { products, favorites } = useShop();
  const [params, setParams] = useSearchParams();
  const { message, perform } = useFeedback();
  const [revealedPriceIds, setRevealedPriceIds] = useState<string[]>([]);

  function setPriceVisible(productId: string, visible: boolean) {
    setRevealedPriceIds((current) =>
      visible
        ? [...new Set([...current, productId])]
        : current.filter((id) => id !== productId),
    );
  }
  const category = params.get("category") ?? "전체";
  const color = params.get("color") ?? "";
  const maximumPrice = params.get("price") ?? "";
  const availableOnly = params.get("stock") === "1";
  const favoritesOnly = params.get("favorites") === "1";
  const showNotice = params.get("notice") === "1";

  const visibleProducts = products.filter(
    (product) =>
      !product.hidden &&
      (category === "전체" || product.category === category) &&
      (!color || product.color === color) &&
      (!maximumPrice || product.price <= Number(maximumPrice)) &&
      (!availableOnly || product.stock > 0) &&
      (!favoritesOnly || favorites.includes(product.id)),
  );

  function changeFilter(name: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true },
    );
  }

  function addToCart(id: string) {
    void perform(
      () => shopApi.addToCart(id),
      "장바구니에 담았습니다. 상단 장바구니에서 확인해 주세요.",
    );
  }

  function toggleFavorite(id: string) {
    const wasFavorite = favorites.includes(id);
    void perform(
      () => shopApi.toggleFavorite(id),
      wasFavorite ? "찜을 해제했습니다." : "찜한 작품에 담았습니다.",
    );
  }

  return {
    products: visibleProducts,
    favorites,
    categories: CATEGORIES,
    colors: COLORS,
    category,
    color,
    maximumPrice,
    availableOnly,
    favoritesOnly,
    showNotice,
    message,
    revealedPriceIds,
    setPriceVisible,
    changeFilter,
    addToCart,
    toggleFavorite,
    resetFilters: () => setParams({}),
  };
}
