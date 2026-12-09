
# 유저의 작업중에서 백앤드 연동할 작업
## 구매자
- 
```ts

export const CATEGORIES = ["노리개", "키링", "팔찌", "장식"] as const;
export const COLORS = ["빨강", "초록", "파랑", "아이보리", "분홍"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Color = (typeof COLORS)[number];

export interface DescriptionBlock {
  id: string;
  type: "text" | "image" | "page-break";
  content: string;
  align?: "left" | "center" | "right";
  width?: "full" | "half";
}

export interface ProductInput {
  name: string;
  category: Category;
  color: Color;
  price: number;
  stock: number;
  summary: string;
  image: string;
  material: string;
  size: string;
  shipping: string;
  care: string;
  hidden: boolean;
  blocks: DescriptionBlock[];
}

export interface Product extends ProductInput {
  id: string;
}

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface OrderLine extends CartLine {
  name: string;
  unitPrice: number;
}

export interface DeliveryInfo {
  recipient: string;
  address: string;
  phone: string;
}

export type PaymentOutcome = "success" | "failure" | "cancel";
export type OrderStatus = "pending" | "paid" | "failed" | "cancelled";

export interface Order {
  id: string;
  items: OrderLine[];
  delivery: DeliveryInfo;
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  source: "cart" | "direct";
  createdAt: string;
}

export interface ShopState {
  products: Product[];
  favorites: string[];
  cart: CartLine[];
  orders: Order[];
}


```

## 판매자