> 이전 구조 분석 기록입니다. 현재 분업·경로 기준은 [디렉토리구조.md](디렉토리구조.md)와 [디자인 전달 계약](01_디자인_전달계약.md)입니다. 파일 링크는 현재 위치로 연결했지만, 본문의 옛 경로·일부 타입 설명은 리팩토링 이전 기준입니다.

# API와 데이터 워크플로우 보고서

작성일: 2026-11-14  
분석 범위: 현재 저장소의 사용자 입력, 초기 데이터, 모의 API, 저장소, React 화면 갱신, 결제 확장 경계.  
전제: 기본 레이아웃과 HTML 구조를 유지한다. 이 보고서는 현재 동작을 설명하며 실제 결제 연동을 구현한 문서가 아니다.

## 1. 결론과 근거 수준

현재 웹사이트는 React와 Vite로 만든 정적 배포 가능한 쇼핑몰 프런트엔드다. `src/api`는 외부 서버에 HTTP 요청을 보내는 코드가 아니라 **브라우저 안에서 실행하는 모의 API**다. `src/data`는 초기 상품을 공급하며, 변경된 데이터는 브라우저 `localStorage`에 저장된다.

| 우선순위 | 확인한 사실 | 신뢰도 | 근거 |
| --- | --- | --- | --- |
| 1 | 상품·찜·장바구니·주문이 하나의 공통 상태로 관리된다 | 높음 | `createShopApi.ts`의 `state`, `commit`, `subscribe` |
| 2 | 저장 성공 후 구독자에게 알리고 React가 화면을 다시 그린다 | 높음 | `commit()`과 `useShop()`의 `useSyncExternalStore` |
| 3 | 기존 저장 데이터가 있으면 초기 상품보다 우선한다 | 높음 | `storage.load() ?? { products: cloneJson(seed), ... }` |
| 4 | 현재 결제는 사용자가 선택한 결과에 따른 시뮬레이션이다 | 높음 | `CheckoutView`의 결과 선택과 `payOrder()` |
| 5 | 화면 구조를 유지하면서 데이터·결제 연결부를 확장할 수 있다 | 중간: 설계 판단 | View, 훅, API가 분리되어 있음. 서버 연결에는 비동기 조회·오류 처리 보완도 필요 |

**현재 범위의 한계:** 실제 결제사, 서버, 공용 DB, 판매자 인증, 외부 결제 승인·웹훅은 구현되어 있지 않다. 결제사나 배포 서비스도 이 보고서에서는 선택하지 않는다.

## 2. 전체 흐름도

```mermaid
flowchart TD
    A[브라우저에서 사이트 접속] --> B[main.tsx → App.tsx]
    B --> C[HashRouter로 페이지 선택]
    D[shopApi.ts에서 공통 API 생성] --> E{localStorage 저장 데이터 존재?}
    E -->|있음| F[저장한 ShopState 복원]
    E -->|없음| G[data/seedProducts.ts의 초기 상품 복사]
    F --> H[API 내부 state]
    G --> H
    C --> I[Page → useXxx 훅 → View]
    H --> J[useShop으로 공통 상태 읽기]
    J --> I
    I --> K[사용자 클릭·입력]
    K --> L{입력 종류}
    L -->|폼·수량 임시값| M[훅의 useState 변경]
    L -->|목록 필터| N[URL 검색 파라미터 변경]
    L -->|저장·찜·장바구니·주문·결제| O[shopApi 메서드 호출]
    O --> P[JSON 복사 → 검증 → 다음 상태 계산]
    P --> Q[commit: localStorage 저장]
    Q -->|성공| R[state 교체 → 구독자 알림]
    R --> J
    Q -->|실패| S[오류 메시지 표시, 상태 교체 안 함]
    M --> I
    N --> I
```

앱의 모듈을 불러올 때 `shopApi.ts`에서 API 인스턴스를 한 번 만든다. 페이지가 바뀌어도 같은 인스턴스를 공유한다. 위 그림의 초기화 흐름과 라우팅 흐름은 이 공통 인스턴스로 연결된다.

## 3. 디렉토리별 역할과 읽는 순서

| 위치 | 역할 | 먼저 볼 부분 |
| --- | --- | --- |
| [domain/types.ts](../src/behavior/domain/types.ts) | 데이터 모양 정의 | `ProductInput`, `ShopState`, `Order` |
| [data/seedProducts.ts](../src/behavior/data/seedProducts.ts) | 예시 상품 6개 생성 | `samples` → `seedProducts` |
| [api/shopApi.ts](../src/behavior/api/shopApi.ts) | 저장소·초기 상품을 조합해 공통 인스턴스 생성 | `createShopApi(...)` |
| [api/createShopApi.ts](../src/behavior/api/createShopApi.ts) | 검증, 상품·장바구니·주문·모의결제 규칙 | `request`, `commit`, 반환 메서드 |
| [api/storage.ts](../src/behavior/api/storage.ts) | 브라우저 저장·복원 | `load`, `save` |
| [state/useShop.ts](../src/behavior/state/useShop.ts) | 공통 상태를 React에 연결 | `useSyncExternalStore` |
| `pages/*/use*.ts` | 페이지별 입력 상태와 API 호출 | 사용자 이벤트 핸들러 |
| `pages/*/*Page.tsx` | 훅과 View 연결 | `model` 전달 |
| `pages/*/*View.tsx` | HTML에 해당하는 JSX 구조, 표시, 이벤트 연결 | `value`, `onChange`, `onClick`, `onSubmit` |

예를 들어 랜딩페이지의 연결은 다음과 같다.

```tsx
// src/pages/landing/LandingPage.tsx의 실제 패턴
export function LandingPage() {
  const model = useLanding();
  return <LandingView model={model} />;
}
```

따라서 API를 확장할 때의 중심은 `api`, `state`, `use*.ts`다. 기존 View의 배치와 태그 구조를 유지하면서 데이터와 핸들러를 연결하는 방향으로 진행할 수 있다.

## 4. data의 값은 어디로 들어가는가?

```text
seedProducts.ts
  → shopApi.ts의 seed 옵션
  → createShopApi()의 초기 state.products
  → useShop()
  → useLanding / useProductDetail / useCart / useCheckout / useSeller
  → 각 View의 상품명·가격·이미지·재고·상세 설명
```

공통 상태는 다음 네 묶음이다.

```ts
interface ShopState {
  products: Product[];   // 상품 전체: 숨긴 상품도 포함
  favorites: string[];   // 찜한 상품 ID
  cart: CartLine[];      // 상품 ID와 수량
  orders: Order[];       // 주문과 결제 상태
}
```

저장 키는 `knot-shop-v1`이다. **이 키로 저장된 데이터가 있으면 seed를 다시 합치거나 덮어쓰지 않는다.** 따라서 `seedProducts.ts`의 가격을 바꾸고 새로고침해도 이미 저장된 브라우저에는 이전 가격이 남을 수 있다. 사용자 입력은 소스 파일을 수정하지 않는다.

저장 데이터가 없는 상태에서는 seed가 메모리에 올라가며, 첫 변경 작업의 `commit()`에서 전체 상태가 저장된다. 저장 데이터 형식이 잘못되면 조용히 초기화하지 않고 오류를 던진다. 현재 형식 검사는 최상위 네 속성이 배열인지 확인하는 수준이다.

이 저장소는 같은 사이트의 해당 브라우저 저장 공간이다. 판매자가 자신의 브라우저에서 등록한 상품이 다른 고객의 브라우저에 배포되는 구조가 아니다. 다른 탭과의 실시간 동기화도 구현되어 있지 않다.

## 5. 사용자 입력별 실제 워크플로우

### 5.1 상품 필터

```text
카테고리·색상·가격·재고 필터 입력
 → LandingView 이벤트
 → useLanding.changeFilter()
 → URL 검색 파라미터 변경
 → useShop의 products를 메모리에서 filter()
 → LandingView의 상품 카드 목록 갱신
```

필터링에 API 요청은 없다. URL의 `category`, `color`, `price`, `stock`, `favorites`, `notice` 값을 훅이 읽는다. 현재 목록 화면은 `listProducts()`를 호출하지 않고 `useShop()`으로 읽은 상품을 직접 필터링한다.

근거: [useLanding.ts](../src/behavior/controllers/useLanding.ts), [LandingView.tsx](../src/design/pages/landing/LandingView.tsx).

### 5.2 판매자의 상품 등록·수정과 이미지

```text
SellerView에서 이름·가격·재고·설명 입력
 → useSeller.updateField / updateBlock
 → 임시 form 상태 변경
 → 저장 버튼
 → 내용 없는 설명 블록 제거
 → shopApi.saveProduct(form, savedId)
 → 검증 후 상품 생성 또는 교체
 → commit → useShop 구독 화면 갱신
```

입력할 때마다 저장되는 것은 아니다. 저장 버튼을 누르기 전에는 훅의 임시 폼에만 있다. 새 상품은 앞에 추가되고, 수정은 같은 ID의 상품을 교체한다. `hidden: true`면 랜딩과 일반 구매에서 제외된다. 상세페이지의 `?preview=1`은 숨긴 상품을 보여주는 미리보기이며 인증 기능은 아니다.

사진 선택은 서버 업로드가 아니다. `readImage()`가 JPG·PNG·WebP, 10MB 이하 파일을 받아 긴 변 최대 1,000px로 줄이고 JPEG data URL로 변환한다. 결과 문자열은 대표 이미지 또는 설명 블록의 `content`에 들어가고, 상품 저장 시 함께 `localStorage`에 저장된다.

상세페이지는 `product.blocks`를 순회해 `text`는 텍스트, `image`는 이미지로 표시한다. 입력한 설명이 HTML 파일을 생성하거나 덮어쓰는 방식이 아니다.

근거: [useSeller.ts](../src/behavior/controllers/useSeller.ts), [readImage.ts](../src/behavior/lib/readImage.ts), [ProductDetailView.tsx](../src/design/pages/detail/ProductDetailView.tsx).

### 5.3 찜과 장바구니

```text
찜 클릭 → toggleFavorite(productId)
 → favorites 배열 토글 → commit
 → 카드·상세의 찜 표시, 헤더 찜 개수 갱신

담기 클릭 → addToCart(productId, quantity)
 → 기존 수량 합산·재고 검사 → commit
 → 장바구니 목록과 헤더 수량 갱신

장바구니 수량 변경 → setCartQuantity(productId, quantity)
 → 수량 교체 또는 0이면 삭제 → commit
```

장바구니에는 상품 객체 전체 대신 ID와 수량을 저장한다. 화면에서는 `products`와 연결해 이름·이미지·현재 가격을 표시한다. 따라서 주문을 만들기 전 장바구니 금액은 상품 가격 수정의 영향을 받는다.

근거: [useCart.ts](../src/behavior/controllers/useCart.ts), [useLayout.ts](../src/design/components/layout/useLayout.ts).

### 5.4 바로 구매와 장바구니 주문

```text
상세의 바로 구매
 → /#/checkout?product=상품ID&quantity=수량
 → URL로 주문할 항목 구성

장바구니의 주문
 → /#/checkout
 → 공통 상태의 cart로 주문할 항목 구성
```

두 경로 모두 주문서에서 배송 정보를 입력한 뒤 같은 `useCheckout.submit()`을 실행한다. `source`로 출처를 구분하며, 바로 구매 성공 시에는 기존 장바구니를 차감하지 않는다.

### 5.5 주문 생성 → 모의결제 → 결과 화면

```mermaid
sequenceDiagram
    actor U as 사용자
    participant V as CheckoutView
    participant H as useCheckout
    participant A as shopApi
    participant S as localStorage / 공통 상태
    U->>V: 배송 정보 입력·결제 제출
    V->>H: submit()
    H->>A: createOrder(items, delivery, source)
    A->>A: 배송 필수값·상품·수량·재고 검증, 금액 계산
    A->>S: pending 주문 저장
    A-->>H: Order 반환
    H->>A: payOrder(order.id, outcome)
    A->>A: success / failure / cancel 처리
    A->>S: 상태·필요한 재고·장바구니 저장
    A-->>H: 변경된 Order 반환
    H->>V: /orders/:id로 이동
    V->>S: useOrderResult → useShop으로 주문 읽기
    V-->>U: 주문 결과 표시
```

- 주문 생성 시 상품명과 단가를 `OrderLine`에 복사한다. 상품 가격이 나중에 바뀌어도 기존 주문 금액은 그대로다.
- 배송비는 현재 `SHIPPING_FEE = 3000`으로 고정이다.
- 주문 생성 단계에서는 재고를 차감하거나 예약하지 않는다.
- 결제 성공 처리 시 재고를 다시 검사하고 차감한다. 장바구니 주문이면 구매한 수량만 차감한다.
- 실패·취소는 주문 상태만 바꾸며 재고·장바구니를 유지한다.
- 이미 `pending`이 아닌 주문의 결제를 다시 호출하면 기존 주문을 반환한다. `failed`·`cancelled` 주문을 같은 ID로 다시 성공시키는 기능은 없다.
- 훅은 제출 중복을 막고, 결제 호출이 예외로 실패하면 같은 마운트 내에서 기존 주문 ID를 재사용한다. 새로고침 후 복구까지 보장하는 구조는 아니다.

근거: [useCheckout.ts](../src/behavior/controllers/useCheckout.ts), [createShopApi.ts](../src/behavior/api/createShopApi.ts), [CheckoutView.tsx](../src/design/pages/checkout/CheckoutView.tsx).

## 6. API 사용법과 샘플 코드

아래 코드는 프로젝트 내부 TypeScript 모듈에서 사용하는 예시다. import 경로는 `src` 바로 아래에 예제 모듈을 둘 때 기준이다. 각 예제는 사용법을 설명하며, 문서 자체가 코드를 실행하지는 않는다.

실제 화면에서는 다음 공통 인스턴스를 사용한다. 모든 변경 메서드는 Promise를 반환하므로 `await`와 오류 처리가 필요하다.

```ts
import { shopApi } from "./api/shopApi";

try {
  await shopApi.addToCart("product-1", 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : "처리 실패");
}
```

### 6.1 전체 메서드 목록

`operation`은 개발 로그의 이름이며 HTTP URL이 아니다.

| 메서드 | 로그 operation | 반환값 | 저장 여부 |
| --- | --- | --- | --- |
| `getSnapshot()` | 없음 | `ShopState` | 없음 |
| `subscribe(listener)` | 없음 | 구독 해제 함수 | 없음 |
| `listProducts()` | `products.list` | `Promise<Product[]>` | 없음 |
| `saveProduct(input, id?)` | `products.save` | `Promise<Product>` | 상품 |
| `toggleFavorite(productId)` | `favorites.toggle` | `Promise<string[]>` | 찜 |
| `addToCart(productId, quantity = 1)` | `cart.add` | `Promise<CartLine[]>` | 장바구니 |
| `setCartQuantity(productId, quantity)` | `cart.quantity` | `Promise<CartLine[]>` | 장바구니 |
| `createOrder(input)` | `orders.create` | `Promise<Order>` | 주문 |
| `payOrder(orderId, outcome)` | `payments.simulate` | `Promise<Order>` | 주문, 성공 시 재고·장바구니 |

### 6.2 getSnapshot(): 현재 공통 상태 읽기

동기 메서드다. 숨긴 상품을 포함한 전체 상태를 반환한다. 반환값은 내부 상태 참조이므로 직접 수정하지 말고 변경 메서드를 사용해야 한다.

```ts
const snapshot = shopApi.getSnapshot();
console.log(snapshot.products);
console.log(snapshot.cart);
console.log(snapshot.orders);

// 계산·가공 목적으로 독립 복사본이 필요할 때
const copiedState = structuredClone(snapshot);
```

### 6.3 subscribe(): 변경 알림 받기

콜백에 새 상태가 인자로 전달되지는 않는다. 알림을 받은 뒤 `getSnapshot()`으로 읽는다. React에서는 직접 구독하기보다 기존 `useShop()`을 사용한다.

```ts
const unsubscribe = shopApi.subscribe(() => {
  const state = shopApi.getSnapshot();
  console.log("장바구니 수량", state.cart.reduce(
    (sum, line) => sum + line.quantity, 0,
  ));
});

// 구독이 필요 없어지는 시점에 호출
unsubscribe();
```

```tsx
import { useShop } from "./state/useShop";

function CartCount() {
  const { cart } = useShop();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  return <span>{count}</span>;
}
```

### 6.4 listProducts(): 공개 상품 조회

입력 없음. `hidden === false`인 상품만 반환한다. 품절 상품은 포함한다. 카테고리·색상 필터를 받는 API는 아니다.

```ts
const products = await shopApi.listProducts();
const available = products.filter((product) => product.stock > 0);
console.log(available.map(({ id, name, price }) => ({ id, name, price })));
```

현재 페이지는 이 메서드 대신 공통 스냅샷을 읽는다. 서버 연동 시 조회 API를 만들기만 하고 끝내면 화면에 데이터가 들어오지 않으므로 상태 연결도 함께 해야 한다.

### 6.5 saveProduct(): 상품 등록·수정

`ProductInput` 전체를 받는다. ID 생략 시 새 UUID를 만들고, ID를 전달하면 해당 상품을 교체한다. 부분 수정 API가 아니다. 이름·대표 이미지 필수, 가격은 1~100,000,000원 정수, 재고는 0~100,000 정수다. 카테고리와 색상은 `domain/types.ts`의 허용값을 따른다.

```ts
import type { ProductInput } from "./domain/types";

const input: ProductInput = {
  name: "새 매듭 키링",
  category: "키링",
  color: "빨강",
  price: 24000,
  stock: 10,
  summary: "손으로 만든 키링",
  image: "images/knot-1.svg",
  material: "매듭실",
  size: "약 18cm",
  shipping: "결제 후 3~5일 이내 출고",
  care: "물과 강한 마찰을 피해주세요.",
  hidden: false,
  blocks: [
    { id: crypto.randomUUID(), type: "text", content: "작품 소개입니다." },
  ],
};

const created = await shopApi.saveProduct(input);
console.log(created.id);

// 부분 변경도 기존 필드를 포함해서 전달
const updated = await shopApi.saveProduct(
  { ...created, price: 26000, stock: 8 },
  created.id,
);

// 숨김: 상품 삭제가 아니라 공개·구매 대상에서 제외
await shopApi.saveProduct({ ...updated, hidden: true }, updated.id);
```

### 6.6 toggleFavorite(): 찜 추가·해제

상품 ID를 받아 찜한 ID 배열 전체를 반환한다. 같은 상품에 다시 호출하면 해제된다. 없는 상품이나 숨긴 상품은 오류다.

```ts
const favorites = await shopApi.toggleFavorite("product-1");
console.log("찜 여부", favorites.includes("product-1"));

// 같은 상품에 다시 호출하면 반대 상태로 변경
const toggledAgain = await shopApi.toggleFavorite("product-1");
console.log(toggledAgain);
```

### 6.7 addToCart(): 장바구니 추가

수량 생략 시 1개다. 기존 행이 있으면 합산하며, 합산 결과가 재고를 초과하면 오류다. 수량은 1 이상의 안전한 정수여야 한다.

```ts
const cart = await shopApi.addToCart("product-1", 2);
console.log(cart); // [{ productId: "product-1", quantity: 2 }, ...]

// 기존 수량에 1개 추가. 기존 수량과 합쳐 재고 이내여야 함
await shopApi.addToCart("product-1");
```

### 6.8 setCartQuantity(): 수량 교체·삭제

추가할 수량이 아니라 최종 수량을 받는다. `0`은 삭제다. 양수는 재고 범위 내 정수여야 한다. 장바구니에 없는 상품의 행을 새로 만들지는 않는다.

```ts
await shopApi.addToCart("product-1", 1);
const changed = await shopApi.setCartQuantity("product-1", 3);
console.log(changed);

const removed = await shopApi.setCartQuantity("product-1", 0);
console.log(removed);
```

### 6.9 createOrder(): 주문 생성

입력은 `items`, `delivery`, `source`다. 이름·단가·합계는 호출자가 보내지 않고 API가 상품 상태를 기준으로 계산한다. 같은 상품 ID가 여러 번 있으면 수량을 합친다. 배송 필수값 검사는 공백 여부이며 상세한 주소·전화번호 유효성 검사는 없다.

```ts
const order = await shopApi.createOrder({
  items: [{ productId: "product-1", quantity: 2 }],
  delivery: {
    recipient: "테스트 구매자",
    phone: "010-0000-0000",
    address: "테스트용 예시 주소",
  },
  source: "direct", // 장바구니 주문은 "cart"
});

console.log(order.id);
console.log(order.status);      // "pending"
console.log(order.items);       // 상품명·주문 시점 단가 포함
console.log(order.shippingFee); // 3000
console.log(order.total);       // 초기 product-1 2개라면 87000
```

`source: "cart"`가 실제 장바구니와 동일한 항목인지까지 검증하지는 않는다. 현재 화면의 훅이 적절한 출처와 항목을 전달하는 구조다.

### 6.10 payOrder(): 모의결제

주문 ID와 `"success" | "failure" | "cancel"`을 받는다. 반환 상태는 각각 `paid`, `failed`, `cancelled`다. **실제 카드 승인이나 청구는 없다.** 아래 예제는 6.9에서 생성한 `order`를 사용한다.

```ts
const paidOrder = await shopApi.payOrder(order.id, "success");
console.log(paidOrder.status); // "paid"

// 같은 주문 재호출: 완료 상태를 그대로 반환, 재고 추가 차감 없음
const repeated = await shopApi.payOrder(order.id, "success");
console.log(repeated.status); // "paid"
```

실패·취소를 시험하려면 각각 별도의 pending 주문을 만든다.

```ts
const makeTestOrder = () => shopApi.createOrder({
  items: [{ productId: "product-1", quantity: 1 }],
  delivery: {
    recipient: "테스트", phone: "010-0000-0000", address: "예시 주소",
  },
  source: "direct",
});

const failureOrder = await makeTestOrder();
const failed = await shopApi.payOrder(failureOrder.id, "failure");
console.log(failed.status); // "failed", 재고 유지

const cancelOrder = await makeTestOrder();
const cancelled = await shopApi.payOrder(cancelOrder.id, "cancel");
console.log(cancelled.status); // "cancelled", 재고 유지
```

## 7. API 생성과 저장소 API

### 7.1 createShopApi(): 독립 인스턴스 만들기

화면에서는 공통 `shopApi`를 사용한다. 학습·테스트에서는 메모리 저장소로 독립 인스턴스를 만들면 실제 브라우저 데이터를 건드리지 않고 전체 흐름을 재현할 수 있다. 다음 예제는 초기 seed 기준으로 실행한다.

```ts
import { createShopApi } from "./api/createShopApi";
import { seedProducts } from "./data/seedProducts";
import type { ShopState } from "./domain/types";

let saved: ShopState | null = null;
const storage = {
  load: (): ShopState | null => saved ? structuredClone(saved) : null,
  save: (state: ShopState): void => { saved = structuredClone(state); },
};

const api = createShopApi({
  storage,
  seed: seedProducts,
  onTrace: ({ operation, request, response }) => {
    console.debug(operation, request, response);
  },
});

await api.addToCart("product-1", 2);
const order = await api.createOrder({
  items: api.getSnapshot().cart,
  delivery: {
    recipient: "테스트", phone: "010-0000-0000", address: "예시 주소",
  },
  source: "cart",
});
await api.payOrder(order.id, "success");

console.assert(api.getSnapshot().products[0].stock === 3);
console.assert(api.getSnapshot().cart.length === 0);
console.assert(api.getSnapshot().orders[0].status === "paid");

// 같은 저장소를 사용한 새 인스턴스는 저장 데이터를 복원
const reloaded = createShopApi({ storage, seed: seedProducts });
console.assert(reloaded.getSnapshot().orders[0].status === "paid");
```

`request()`는 입력과 응답을 JSON 직렬화로 복사한다. 따라서 이 경계에서는 파일 객체·함수 등을 전달하는 설계가 아니다. `onTrace`는 성공한 요청·응답을 기록하며 오류 경로는 별도의 실패 로그로 기록하지 않는다.

### 7.2 createBrowserStorage(), load(), save()

`load()`는 저장 상태 또는 `null`을 동기 반환하고, `save()`는 상태 전체를 JSON으로 저장한다. 아래 코드는 동작 설명용이다. 앱 실행 중 직접 `storage.save()`를 호출하면 API 메모리 상태와 React에 변경 알림이 전달되지 않는다. 화면 변경에는 반드시 `shopApi` 메서드를 사용한다.

```ts
import { createBrowserStorage } from "./api/storage";

// 브라우저 환경에서 사용
const browserStorage = createBrowserStorage();
const restored = browserStorage.load();
console.log(restored?.products.length ?? "저장 데이터 없음");

// save의 호출 형태: 실제 앱에서는 commit()이 수행
// browserStorage.save(nextState);
```

저장 공간 부족 시 `save()`가 오류를 던진다. `commit()`은 저장을 먼저 수행하므로 이 경우 메모리 상태를 교체하거나 화면에 변경을 알리지 않는다.

## 8. API 결과가 화면에 반영되는 정확한 원리

```text
await shopApi.addToCart(...)
  → 다음 cart 계산
  → commit(nextState)
      1. storage.save(nextState)
      2. state = nextState
      3. listeners 순회하며 notify()
  → useSyncExternalStore가 getSnapshot()으로 새 상태 확인
  → useShop을 쓰는 페이지·컴포넌트 재렌더링
  → View가 model 값으로 DOM 갱신
```

API 반환값만으로 화면이 자동 갱신되는 것이 아니라 **공통 상태의 교체와 구독 알림**이 갱신의 핵심이다. `useFeedback.perform()`은 API 오류 또는 성공 안내를 별도 메시지 상태로 표시한다. 주문·상품도 같은 알림 체계를 사용한다.

## 9. 정적 사이트에서 실제 결제까지 확장할 때의 경계

이 절은 현재 구현 사실과 구분한 확장 설계 방향이다. 구체적인 SDK 호출·인증 방식·콜백 URL은 결제사 선정 후 해당 공식 문서로 검증해야 한다.

현재 프런트엔드는 정적으로 배포할 수 있다. `HashRouter`는 `/#/products/product-1`처럼 해시 뒤 경로로 페이지를 선택한다. 그러나 **현재 브라우저의 `outcome` 입력만으로 `paid`를 확정하는 로직은 실제 결제의 승인 근거로 사용할 수 없다.**

확장 시에는 정적 화면과 별개로 신뢰할 수 있는 서버 측 주문·결제 처리 경계가 필요하다. 서버리스 함수를 사용하는 방식도 검토할 수 있지만 아직 선택된 구성은 아니다.

```mermaid
flowchart LR
    U[기존 정적 React 화면] --> A[서버 API: 상품·주문·결제 검증]
    A --> D[공용 DB: 상품·재고·주문]
    U --> P[결제사 결제창]
    P --> R[프런트엔드 복귀 화면]
    R --> A
    A --> P
    P --> W[서버 알림·웹훅 처리]
    W --> D
    A --> S[검증한 주문 상태 응답]
    S --> U
```

| 현재 연결 지점 | 확장할 책임 | 기존 화면과의 관계 |
| --- | --- | --- |
| `shopApi.ts` | 모의 구현과 실제 통신 구현을 연결하는 진입점 | 훅이 호출하는 인터페이스 유지 검토 |
| `listProducts`와 `useShop` | 서버 조회 결과를 공통 상태에 반영, 로딩·오류 처리 | 목록·상세 데이터 공급 |
| `saveProduct` | 판매자 인증·권한 검사, 공용 DB 저장 | 현재 폼과 제출 흐름 활용 |
| `readImage` | 실제 파일 저장소 업로드와 이미지 URL 관리 | 현재 파일 선택 UI 활용 |
| `createOrder` | 서버 상품 가격·재고로 금액 계산, 주문 영속 저장 | 현재 배송 정보·주문 항목 전달 |
| `payOrder` | 결제사 연동과 서버의 승인 검증 | `outcome`을 승인 근거로 쓰는 방식 교체 |
| `useOrderResult` | 서버에서 검증된 주문 상태 조회 | 현재 결과 화면에 상태 표시 |
| `commit`의 재고·주문 처리 | 동시 구매·중복 요청·재시도를 고려한 서버 트랜잭션 | 확정 결과를 공통 상태에 동기화 |

단순히 `storage.ts`를 DB 호출로 바꾸는 것만으로는 충분하지 않다. 현재 `load()`와 `getSnapshot()`은 동기식이므로 비동기 서버 조회 결과를 화면 상태에 반영하는 처리가 필요하다. 실제 결제에서는 결제창 복귀·서버 승인·서버 알림의 중복과 순서도 고려해야 한다.

기본 레이아웃은 유지할 수 있지만 현재의 “모의결제 결과” 입력과 체험 안내 문구는 실제 결제용 의미와 동작으로 바꿔야 한다. 구체적인 UI 변경 범위는 연동 방식이 정해진 뒤 판단한다.

## 10. 오늘 이해·검증할 순서와 완료 기준

1. `domain/types.ts`로 상품·장바구니·주문의 데이터 모양을 읽는다.
2. `seedProducts → shopApi → state → useShop → View`를 따라 상품 하나가 보이는 과정을 확인한다.
3. 판매자 폼의 임시 상태와 저장 후 공통 상태를 구분한다.
4. 찜·장바구니를 조작해 개발자 콘솔의 `[Mock API JSON]` 로그와 화면 변화를 함께 확인한다.
5. 독립 메모리 인스턴스로 주문 생성과 결제 성공·실패·취소를 확인한다.
6. 현재 로컬 모의 기능과 앞으로 서버가 맡을 기능을 구분한다.

완료 기준은 각 사용자 입력에 대해 “어느 훅 → 어느 API → 어느 상태 → 어느 View”인지 설명할 수 있고, 실제 결제에 필요한 서버 경계를 식별하는 것이다. 실제 결제 연동 완료는 별도의 구현·검증 단계다.

## 11. 검증 근거와 남은 한계

- 코드 경로를 직접 읽어 현재 동작을 추적했다. 주요 근거는 위 파일 링크에 연결했다.
- `npm test` 실행 결과: **8개 통과, 0개 실패**.
- 기존 테스트가 확인하는 항목: 상품 등록·수정·숨김·복원, 장바구니 합산·재고 초과, 결제 성공의 중복 차감 방지, 실패·취소 유지, 결제 시 재고 재검사, 저장 실패 시 상태 유지, 잘못된 입력 차단.
- 테스트의 저장소는 메모리 구현이다. 실제 브라우저의 저장 한도·이미지 변환·화면 클릭 흐름을 E2E로 검증한 결과는 아니다.
- 현재 테스트는 실제 결제사 연동·다중 사용자 동시 구매·판매자 권한을 검증하지 않는다. 해당 기능은 아직 구현되어 있지 않다.
- 이 보고서를 작성하면서 앱 코드, 레이아웃, HTML 구조는 변경하지 않았다.
