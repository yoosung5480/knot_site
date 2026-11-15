/** 페이지의 데이터·콜백 계약. Hook·View 구현에 의존하지 않습니다. */
import type { Order } from "../../shared/domain/types";

export interface OrderResultModel {
  order: Order | undefined;
  title: string;
}
