import type { OrderResultModel } from "./types";
import { useParams } from "react-router";
import { useShop } from "../../shared/hooks/useShop";

export function useOrderResult(): OrderResultModel {
  const { id } = useParams();
  const { orders } = useShop();
  const order = orders.find((item) => item.id === id);
  const titles = {
    paid: "마음을 담은 주문이 완료됐어요.",
    failed: "모의결제가 실패했어요.",
    cancelled: "모의결제를 취소했어요.",
    pending: "결제를 기다리고 있어요.",
  };
  return {
    order,
    title: order ? titles[order.status] : "주문을 찾을 수 없어요.",
  };
}
