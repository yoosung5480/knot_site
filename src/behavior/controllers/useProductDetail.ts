import type { ProductDetailModel } from "../contracts";
import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { useShop } from "../state/useShop";
import { useFeedback } from "../state/useFeedback";
import { shopApi } from "../api/shopApi";
import { groupStoryPages } from "../lib/story";

export function useProductDetail(): ProductDetailModel {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { products, favorites } = useShop();
  const [quantity, setQuantity] = useState(1);
  const [priceVisible, setPriceVisible] = useState(false);
  const [storyPageIndex, setStoryPageIndex] = useState(0);
  const { message, setMessage, perform } = useFeedback();
  const product = products.find((item) => item.id === id);
  const preview = params.get("preview") === "1";
  const available = product && (!product.hidden || preview);
  const validQuantity = Boolean(
    product &&
    Number.isInteger(quantity) &&
    quantity > 0 &&
    quantity <= product.stock,
  );

  function addToCart() {
    if (!product) return;
    if (!validQuantity) return setMessage("구매 가능한 수량을 확인해 주세요.");
    void perform(
      () => shopApi.addToCart(product.id, quantity),
      "장바구니에 담았습니다.",
    );
  }

  function toggleFavorite() {
    if (!product) return;
    void perform(
      () => shopApi.toggleFavorite(product.id),
      "찜한 작품을 변경했습니다.",
    );
  }

  function buyNow() {
    if (!product) return;
    if (!validQuantity) return setMessage("구매 가능한 수량을 확인해 주세요.");
    navigate(`/checkout?product=${product.id}&quantity=${quantity}`);
  }

  return {
    product: available ? product : undefined,
    quantity,
    priceVisible,
    setPriceVisible,
    storyPages: groupStoryPages(product?.blocks ?? []),
    storyPageIndex,
    setStoryPageIndex,
    setQuantity,
    message,
    addToCart,
    toggleFavorite,
    buyNow,
    favorite: id ? favorites.includes(id) : false,
    total: product
      ? product.price * (Number.isFinite(quantity) ? quantity : 0)
      : 0,
    canBuy: validQuantity && !product?.hidden,
  };
}
