# API JSON 입출력 명세서

| 모듈 | 함수 | 직접 호출자 | 호출 시점 | 기능 | 상세 |
|---|---|---|---|---|---|
| `shared/api/session.ts` | `getSession` | VisitorStore.initialize | 앱 첫 진입 | 회원 여부와 판매자 데모 접근 정보를 조회 | [상세](#getsession) |
| `shared/api/memberCart.ts` | `getCart` | VisitorStore.initialize, refreshMemberCart | 앱 첫 진입 · 사용자 동작 | 회원 카트 품목 복원 | [상세](#getcart) |
| `shared/api/memberCart.ts` | `addCartItem` | VisitorStore.addToCart | 사용자 동작 | 회원 카트에 지정한 수량을 더함 | [상세](#addcartitem) |
| `shared/api/memberCart.ts` | `setCartQuantity` | VisitorStore.setCartQuantity | 사용자 동작 | 회원 카트 행의 수량 설정 또는 삭제 | [상세](#setcartquantity) |
| `shared/api/catalog.ts` | `listPublicProducts` | useLanding | 페이지 진입 | 공개 작품 목록 조회 | [상세](#listpublicproducts) |
| `shared/api/catalog.ts` | `getPublicProduct` | useProductDetail | 페이지 진입 | 공개 작품 한 건 조회 | [상세](#getpublicproduct) |
| `shared/api/catalog.ts` | `getCartProductSummaries` | useCart | 사용자 동작 | 담긴 ID들의 현재 표시·구매 정보 조회 | [상세](#getcartproductsummaries) |
| `shared/api/sellerProduct.ts` | `getSellerProduct` | useSeller, useProductDetail | 페이지 진입 | 판매자 편집 원본 또는 저장된 숨김 작품 조회 | [상세](#getsellerproduct) |
| `pages/seller/api.ts` | `listSellerProducts` | useSeller | 페이지 진입 | 숨김을 포함한 관리 작품 목록 조회 | [상세](#listsellerproducts) |
| `pages/seller/api.ts` | `listSellerOrders` | useSeller | 페이지 진입 | 판매자 주문 관리 목록 조회 | [상세](#listsellerorders) |
| `pages/seller/api.ts` | `createProduct` | useSeller | 사용자 동작 | 새 작품 등록 | [상세](#createproduct) |
| `pages/seller/api.ts` | `updateProduct` | useSeller | 사용자 동작 | 기존 ID의 작품 전체를 수정 | [상세](#updateproduct) |
| `pages/checkout/api.ts` | `getQuote` | useCheckout | 페이지 진입 | 현재 품목의 주문 가능 여부와 견적 조회 | [상세](#getquote) |
| `pages/checkout/api.ts` | `createOrder` | useCheckout | 사용자 동작 | 주문 금액을 확정하고 결제 대기 주문 생성 | [상세](#createorder) |
| `pages/checkout/api.ts` | `simulatePayment` | useCheckout | 사용자 동작 | 주문에 모의결제 결과 반영 | [상세](#simulatepayment) |
| `pages/order-result/api.ts` | `getOrderResult` | useOrderResult | 페이지 진입 | URL의 주문 결과 한 건 조회 | [상세](#getorderresult) |

공통 4개 모듈의 8개 함수와 페이지 전용 3개 모듈의 8개 함수를 합쳐 총 16개입니다. 요청 표의 함수명을 세면 16개로 본문의 17개 표기와 차이가 있습니다. 이름은 표를 따랐습니다. 클래스 다이어그램의 `getQuote(items, source)`에서 구매 경로는 양쪽 계산식이 같아 생략했고, `createOrder(input, requestKey)`의 키는 주문 입력과 함께 한 객체로 묶었습니다. `SellerProductApi`와 `SellerProductReadApi`는 같은 파일을 가리킵니다. 전송 도우미 `request`와 저장소 구독 함수는 이 수에서 제외합니다.

## 예시를 읽는 방법

- 시그니처의 `Promise<T>`에서 성공 출력은 `await`로 얻는 `T`입니다. 함수 호출 예시는 브라우저 내부 계약입니다. HTTP 주소, 요청 본문, 메서드, 상태 코드, 인증 방식은 **백엔드 합의 필요**입니다.
- JSON 배열과 원시값도 그대로 표시합니다. 위치 인자가 여러 개인 함수에서만 이름을 붙여 묶습니다. 입력 없음은 인자 0개를 뜻합니다. 계약상 선택 필드는 생략할 수 있습니다. 이 문서에서 입력 필드와 성공 객체 필드에 `null`을 받는 계약은 없습니다. 단건 조회에서의 부재는 해당 항목에 별도로 적었습니다.
- **실패**의 오류 객체는 Promise가 거절됐을 때 `catch (error)`에서 읽는 `name`과 `message`입니다. 함수가 정상 반환하는 값이나 HTTP 오류 본문으로 해석하지 않습니다.
- [테스트 작품](../tests/helpers/fixtures.ts) 한 개를 가진 상점을 예로 듭니다. 결제 예시에서 `product-1` 한 점의 단가는 42,000원, 초기 재고는 5개, 카트는 이 작품 1개입니다. 주문 생성 시 발급된 예시 ID와 시각을 결제·조회에서도 그대로 사용합니다. 판매자 등록·수정·숨김 조회 예시는 각각 별도 상태에서 실행합니다. 예시의 회원 카트는 테스트용 회원 한 명의 카트입니다.

## 공통 필드 사전

### 작품과 이야기

`ProductInput`은 아래 입력 필드를 모두 가지며 `Product`는 여기에 `id`가 추가됩니다. 조회된 작품의 가격은 화면에서 가격을 공개하기 전에도 숫자로 전달됩니다. [타입](../src/shared/domain/types.ts) · [저장 데이터 검증](../src/shared/domain/validation.ts)

| 필드 | 타입·필수 여부 | 의미와 제약 |
|---|---|---|
| `id` | string, Product 필수 | 작품 식별자. 로컬 등록 시 발급되고 수정 시 유지됩니다. |
| `name` | string, 필수 | 공백만 있는 이름은 거절하며 저장할 때 앞뒤 공백을 제거합니다. |
| `category` | string, 필수 | 노리개, 키링, 팔찌, 장식 중 하나입니다. |
| `color` | string, 필수 | 빨강, 초록, 파랑, 아이보리, 분홍 중 하나입니다. |
| `price` | number, 필수 | 판매 단가(원). 1~100,000,000의 정수입니다. |
| `stock` | number, 필수 | 남은 수량(개). 0~100,000의 정수이며 0은 품절입니다. |
| `summary`, `material`, `size`, `shipping`, `care` | 각각 string, 필수 | 소개, 재료, 크기, 배송 안내, 관리 안내입니다. 빈 문자열을 쓸 수 있습니다. |
| `image` | string, 필수 | 대표 이미지 경로 또는 데이터 URL입니다. 빈 문자열은 거절합니다. |
| `hidden` | boolean, 필수 | 참이면 공개 전시에서 제외되고 구매할 수 없습니다. |
| `blocks` | DescriptionBlock[], 필수 | 작품 이야기의 표시 순서입니다. 빈 배열을 허용합니다. |
| `blocks[].id`, `type`, `content` | 각각 string, 필수 | ID는 작품 내에서 중복될 수 없는 비어 있지 않은 문자열입니다. 종류는 `text`(글), `image`(사진 경로), `page-break`(페이지 구분)입니다. 내용에는 빈 문자열을 쓸 수 있습니다. |
| `blocks[].align`, `width` | 각각 string, 선택 | 정렬은 `left/center/right`, 폭은 `full/half`입니다. 생략 시 화면에서는 왼쪽 정렬·전체 폭을 사용합니다. 두 필드에 `null`을 지정하면 거절됩니다. |

### 카트, 배송지와 주문

| 타입·필드 | 타입·필수 여부 | 의미와 제약 |
|---|---|---|
| `CartLine.productId`, `quantity` | string, number, 모두 필수 | 작품 식별자와 개수입니다. 담긴 수량은 1 이상의 안전한 정수입니다. 수량 변경 함수에 전달하는 0은 삭제 명령입니다. |
| `OrderLine` | CartLine + 필수 `name: string`, `unitPrice: number` | 주문 당시 작품명과 원 단위 단가입니다. 주문 조회·결제 결과에서도 이 값을 유지합니다. |
| `DeliveryInfo.recipient`, `phone`, `address` | 각각 string, 필수 | 받는 분, 연락처, 주소입니다. 세 값 모두 공백을 제거한 뒤 한 글자 이상이어야 합니다. 연락처의 별도 숫자 패턴 검사는 없습니다. |
| `Order.id`, `createdAt` | 각각 string, 필수 | 로컬 신규 주문 ID는 `order-`에 재시도 키를 붙인 문자열입니다. 시각은 생성 당시 UTC ISO 8601 문자열입니다. 기존에 저장된 다른 형태의 ID도 조회에 사용할 수 있습니다. |
| `Order.items`, `delivery` | OrderLine[], DeliveryInfo, 필수 | 합산한 주문 품목과 주문에 기록한 배송지입니다. |
| `Order.subtotal`, `shippingFee`, `total` | 각각 number, 필수 | 원 단위 정수입니다. 품목 합계는 단가 × 수량의 합, 배송비는 주문당 3,000원, 총액은 두 금액의 합입니다. |
| `Order.source` | string, 필수 | `cart`는 장바구니 구매, `direct`는 바로 구매입니다. |
| `Order.status` | string, 필수 | `pending`은 결제 대기, `paid`는 성공, `failed`는 실패, `cancelled`는 취소입니다. 종결 상태는 결제 재호출 후에도 유지됩니다. |

브라우저에서 기존 저장 자료를 복원할 때 접근 제한이 발생하면 최근 캐시를 사용하고 캐시가 없으면 기본 전시를 엽니다. 손상된 작품 자료는 원본을 보존하고 기본 전시를 열며, 손상된 방문자 자료는 빈 찜·카트로 열고 화면에 안내합니다. 저장 중 오류가 발생한 변경 함수는 Promise를 거절합니다. 내보내기용 오류 코드나 서버 상태 코드가 없습니다. 작품·주문과 테스트용 회원 카트는 `knot-shop-v1`, 비회원 카트·찜은 `knot-visitor-v1`에 저장합니다. [브라우저 저장소](../src/shared/api/storage.ts)

Web Locks를 지원하는 환경에서는 로컬 어댑터를 통한 같은 출처의 쓰기가 같은 잠금을 사용합니다. 미지원 환경에서는 탭 사이의 쓰기가 겹칠 수 있습니다. 한 작업이 v1 키 두 개를 변경하다 실패하면 이미 쓴 키를 원래 값으로 돌리는 작업을 시도합니다. 복구까지 실패할 수 있으므로 여러 클라이언트의 재고·주문을 일관되게 확정하는 서버 트랜잭션은 별도로 합의해야 합니다. [쓰기 잠금](../src/shared/api/localAdapter.ts) · [저장과 복구](../src/shared/api/storage.ts)

## 함수별 상세

### `getSession`

방문자 초기화에서 호출합니다. 이 결과로 카트의 저장 경로를 고릅니다. 공개 작품 조회는 세션이 준비되는 동안 시작할 수 있습니다. [구현 파일](../src/shared/api/session.ts)

```ts
getSession(): Promise<Session>
```

**입력**

입력 없음

**성공 출력**

```json
{"kind": "guest", "canManageProducts": true}
```

**필드** 필수 문자열 `kind`는 `guest` 또는 `member`입니다. 필수 불리언 `canManageProducts`는 판매자 기능 사용 가능 여부입니다. 로컬 기본값은 비회원이고 판매자 데모를 열 수 있습니다.

**실패** 타입에 맞는 입력을 받은 기본 로컬 어댑터에는 이 조회를 거절하는 업무 조건이 없습니다.

**재호출과 상태** 읽기 전용입니다. 기본 로컬 데모에서는 같은 비회원 세션을 반환합니다.

### `getCart`

부트스트랩에서 세션이 회원이면 호출합니다. 결제 또는 다른 탭의 회원 카트 변경 알림을 받으면 재조회합니다. 기본 비회원은 방문자 저장소에서 카트를 복원합니다. [구현 파일](../src/shared/api/memberCart.ts)

```ts
getCart(): Promise<CartLine[]>
```

**입력**

입력 없음

**성공 출력**

```json
[
  {"productId": "product-1", "quantity": 1}
]
```

**필드** 성공 값은 회원 카트 전체입니다. 각 원소는 [카트·배송지·주문 필드 사전](#카트-배송지와-주문)의 CartLine입니다. 예시는 로컬 어댑터에 회원 세션을 주입한 경우입니다.

**실패** 회원 세션이 아니면 `Error`로 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "회원 장바구니는 회원 세션이 필요합니다."}
```

**재호출과 상태** 읽기 전용입니다. 빈 카트의 성공 값은 `[]`입니다. 같은 상태에서 다시 읽으면 같은 품목·수량이 나옵니다.

### `addCartItem`

회원이 랜딩 또는 상세에서 담기를 누르면 VisitorStore가 호출합니다. [구현 파일](../src/shared/api/memberCart.ts)

```ts
addCartItem(productId: string, quantity = 1): Promise<CartLine[]>
```

**입력**

위치 인자를 시그니처 순서대로 이름 붙여 묶은 표기입니다.

```json
{"productId": "product-1", "quantity": 1}
```

**성공 출력**

```json
[
  {"productId": "product-1", "quantity": 1}
]
```

**필드** `productId`는 필수 문자열, `quantity`는 개 단위 추가량(number, 선택)이며 생략하면 1개입니다. `null`은 허용하지 않습니다. 결과는 변경 후의 카트 전체입니다. [카트·배송지·주문 필드 사전](#카트-배송지와-주문)

**실패** 회원 세션이 아니면 거절됩니다. 수량이 양의 안전한 정수가 아니거나 대상이 숨김·미등록이거나 재고를 넘으면 `Error`로 거절됩니다. 브라우저 저장을 완료하지 못해도 `Error`로 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "장바구니 수량이 남은 재고를 초과합니다."}
```

**재호출과 상태** 예시는 빈 카트에 1개를 담았습니다. 같은 인자로 다시 호출하면 재고가 허용하는 한 수량은 2개가 됩니다.

### `setCartQuantity`

회원이 카트 패널에서 수량을 바꾸거나 삭제하면 호출합니다. [구현 파일](../src/shared/api/memberCart.ts)

```ts
setCartQuantity(productId: string, quantity: number): Promise<CartLine[]>
```

**입력**

위치 인자를 시그니처 순서대로 이름 붙여 묶은 표기입니다.

```json
{"productId": "product-1", "quantity": 0}
```

**성공 출력**

```json
[]
```

**필드** `productId`(string)와 최종 수량 `quantity`(number, 개)는 필수입니다. 0은 삭제이고 양수는 재고 이내의 안전한 정수입니다. 결과 원소는 [카트·배송지·주문 필드 사전](#카트-배송지와-주문)의 CartLine입니다.

**실패** 회원 세션이 아니면 거절됩니다. 양수 설정은 담기와 같은 유효성·재고 검사를 적용합니다. 잘못된 수량·구매 불가 작품·재고 초과·저장 실패 시 `Error`로 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "남은 재고를 초과했습니다."}
```

**재호출과 상태** 같은 최종 수량으로 덮어씁니다. 0이면 숨겨진 작품도 삭제할 수 있으며 반복 삭제해도 카트는 같습니다. 양수 설정은 기존 행만 변경합니다.

### `listPublicProducts`

랜딩 진입 및 작품 자료 변경 시 조회합니다. URL의 분류·색상·찜 필터와 작품별 가격 공개는 받은 목록에서 화면이 처리합니다. [구현 파일](../src/shared/api/catalog.ts)

```ts
listPublicProducts(): Promise<Product[]>
```

**입력**

입력 없음

**성공 출력**

```json
[
  {
    "id": "product-1",
    "name": "붉은 인연, 생쪽매듭",
    "category": "노리개",
    "color": "빨강",
    "price": 42000,
    "stock": 5,
    "summary": "소중한 마음을 한 올씩 엮었습니다.",
    "image": "images/knot-1.svg",
    "material": "매듭실 · 장식 부자재",
    "size": "전체 길이 약 18cm (예시)",
    "shipping": "결제 후 3~5일 이내 출고",
    "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
    "hidden": false,
    "blocks": [
      {
        "id": "story-1",
        "type": "text",
        "content": "실을 고르고, 매듭을 맺고, 다시 모양을 다듬습니다.\n손끝에서 수없이 오간 시간은 작은 매듭 안에 고스란히 남습니다."
      },
      {"id": "photo-1", "type": "image", "content": "images/knot-1.svg"},
      {"id": "ending-1", "type": "text", "content": "가까이 볼수록, 오래 곁에 두고 싶은.\n우리의 오래된 아름다움을 일상 속에서 편안하게 만나보세요."}
    ]
  }
]
```

**필드** 배열 원소는 [작품 필드 사전](#작품과-이야기)의 Product입니다. 숨김은 제외하며 품절은 포함합니다.

**실패** 타입에 맞는 입력을 받은 기본 로컬 어댑터에는 이 조회를 거절하는 업무 조건이 없습니다. 공개 작품이 없는 경우는 성공입니다.

**재호출과 상태** 읽기 전용입니다. 빈 전시는 `[]`입니다. 등록·수정·숨김 또는 결제 후 다시 읽으면 현재 저장된 결과가 반영됩니다.

### `getPublicProduct`

작품 상세에서 URL의 ID를 읽고 바로 호출합니다. 판매자 미리보기에서도 공개 작품은 같은 조회 결과를 표시합니다. [구현 파일](../src/shared/api/catalog.ts)

```ts
getPublicProduct(id: string): Promise<Product | undefined>
```

**입력**

인자 하나에 전달하는 문자열입니다.

```json
"product-1"
```

**성공 출력**

```json
{
  "id": "product-1",
  "name": "붉은 인연, 생쪽매듭",
  "category": "노리개",
  "color": "빨강",
  "price": 42000,
  "stock": 5,
  "summary": "소중한 마음을 한 올씩 엮었습니다.",
  "image": "images/knot-1.svg",
  "material": "매듭실 · 장식 부자재",
  "size": "전체 길이 약 18cm (예시)",
  "shipping": "결제 후 3~5일 이내 출고",
  "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
  "hidden": false,
  "blocks": [
    {
      "id": "story-1",
      "type": "text",
      "content": "실을 고르고, 매듭을 맺고, 다시 모양을 다듬습니다.\n손끝에서 수없이 오간 시간은 작은 매듭 안에 고스란히 남습니다."
    },
    {"id": "photo-1", "type": "image", "content": "images/knot-1.svg"},
    {"id": "ending-1", "type": "text", "content": "가까이 볼수록, 오래 곁에 두고 싶은.\n우리의 오래된 아름다움을 일상 속에서 편안하게 만나보세요."}
  ]
}
```

**필드** 입력은 작품 ID(string, 필수), 성공 값은 [작품 필드 사전](#작품과-이야기)의 Product입니다.

**실패** 타입에 맞는 입력을 받은 기본 로컬 어댑터에는 이 조회를 거절하는 업무 조건이 없습니다. 숨김이거나 ID와 일치하는 작품이 없으면 Promise가 `undefined`로 이행합니다. 이 경우에는 JSON 출력이 없습니다.

**재호출과 상태** 읽기 전용입니다. 같은 ID라도 판매자가 숨김으로 바꾸면 다음 조회에서 빈 결과를 받습니다.

### `getCartProductSummaries`

방문자 초기화가 끝났고 담긴 ID가 있을 때 카트 패널을 열면 호출합니다. 열린 동안 ID나 작품 데이터가 바뀌면 다시 조회합니다. [구현 파일](../src/shared/api/catalog.ts)

```ts
getCartProductSummaries(ids: string[]): Promise<CartProductSummary[]>
```

**입력**

인자 하나에 전달하는 실제 배열입니다.

```json
[
  "product-1"
]
```

**성공 출력**

```json
[
  {
    "id": "product-1",
    "name": "붉은 인연, 생쪽매듭",
    "price": 42000,
    "stock": 5,
    "hidden": false,
    "image": "images/knot-1.svg"
  }
]
```

**필드** 필수 문자열 배열에 담긴 각 작품 ID의 요약입니다. `id`, `name`, `image`는 필수 문자열, `price`(원), `stock`(개)은 필수 정수, `hidden`은 필수 boolean입니다. 숨김·재고 부족인 기존 행도 삭제할 수 있게 표시합니다.

**실패** 타입에 맞는 입력을 받은 기본 로컬 어댑터에는 이 조회를 거절하는 업무 조건이 없습니다. 존재하지 않는 ID는 결과에서 빠집니다.

**재호출과 상태** 읽기 전용이며 빈 요청과 조회 가능한 항목이 없는 요청은 `[]`입니다. 최근 판매가와 재고를 반환합니다. 중복 ID는 한 번만 반환하며 입력 순서를 따릅니다.

### `getSellerProduct`

판매자 수정 화면이 진입 시 원본을 조회합니다. 상세 미리보기에서는 공개 조회에 작품이 없고 URL에 `preview=1`이 있을 때 사용합니다. 저장 전 이야기 미리보기는 편집 초안을 사용합니다. [구현 파일](../src/shared/api/sellerProduct.ts)

```ts
getSellerProduct(id: string): Promise<Product | undefined>
```

**입력**

인자 하나에 전달하는 문자열입니다.

```json
"product-1"
```

**성공 출력**

```json
{
  "id": "product-1",
  "name": "붉은 인연, 생쪽매듭",
  "category": "노리개",
  "color": "빨강",
  "price": 42000,
  "stock": 5,
  "summary": "소중한 마음을 한 올씩 엮었습니다.",
  "image": "images/knot-1.svg",
  "material": "매듭실 · 장식 부자재",
  "size": "전체 길이 약 18cm (예시)",
  "shipping": "결제 후 3~5일 이내 출고",
  "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
  "hidden": true,
  "blocks": [
    {
      "id": "story-1",
      "type": "text",
      "content": "실을 고르고, 매듭을 맺고, 다시 모양을 다듬습니다.\n손끝에서 수없이 오간 시간은 작은 매듭 안에 고스란히 남습니다."
    },
    {"id": "photo-1", "type": "image", "content": "images/knot-1.svg"},
    {"id": "ending-1", "type": "text", "content": "가까이 볼수록, 오래 곁에 두고 싶은.\n우리의 오래된 아름다움을 일상 속에서 편안하게 만나보세요."}
  ]
}
```

**필드** 입력은 작품 ID(string, 필수), 성공 값은 숨김을 포함하는 [작품 필드 사전](#작품과-이야기)의 Product입니다.

**실패** 세션에 판매자 권한이 없으면 `Error`로 거절됩니다. 권한이 있고 ID가 없으면 Promise가 `undefined`로 이행하며 JSON 출력이 없습니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "판매자 권한이 필요합니다."}
```

**재호출과 상태** 읽기 전용이며 저장된 원본을 읽습니다. 같은 ID를 다시 읽으면 최근 저장된 내용이 나옵니다.

### `listSellerProducts`

판매자 화면 진입 및 작품 변경 시 관리 목록을 조회합니다. [구현 파일](../src/pages/seller/api.ts)

```ts
listSellerProducts(): Promise<Product[]>
```

**입력**

입력 없음

**성공 출력**

```json
[
  {
    "id": "product-1",
    "name": "붉은 인연, 생쪽매듭",
    "category": "노리개",
    "color": "빨강",
    "price": 42000,
    "stock": 5,
    "summary": "소중한 마음을 한 올씩 엮었습니다.",
    "image": "images/knot-1.svg",
    "material": "매듭실 · 장식 부자재",
    "size": "전체 길이 약 18cm (예시)",
    "shipping": "결제 후 3~5일 이내 출고",
    "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
    "hidden": false,
    "blocks": [
      {
        "id": "story-1",
        "type": "text",
        "content": "실을 고르고, 매듭을 맺고, 다시 모양을 다듬습니다.\n손끝에서 수없이 오간 시간은 작은 매듭 안에 고스란히 남습니다."
      },
      {"id": "photo-1", "type": "image", "content": "images/knot-1.svg"},
      {"id": "ending-1", "type": "text", "content": "가까이 볼수록, 오래 곁에 두고 싶은.\n우리의 오래된 아름다움을 일상 속에서 편안하게 만나보세요."}
    ]
  }
]
```

**필드** 배열 원소는 [작품 필드 사전](#작품과-이야기)의 Product입니다. 공개·숨김·품절을 포함합니다.

**실패** 세션에 판매자 권한이 없으면 `Error`로 거절됩니다. 권한이 있고 관리할 작품이 없는 경우는 성공입니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "판매자 권한이 필요합니다."}
```

**재호출과 상태** 읽기 전용입니다. 비어 있으면 `[]`이며 새로 등록한 작품은 로컬 목록 맨 앞에 들어갑니다.

### `listSellerOrders`

판매자 화면 진입 또는 로컬 주문 변경 후 관리용 주문 목록을 조회합니다. [구현 파일](../src/pages/seller/api.ts)

```ts
listSellerOrders(): Promise<Order[]>
```

**입력**

입력 없음

**성공 출력**

```json
[
  {
    "id": "order-checkout-example-1",
    "items": [
      {"productId": "product-1", "quantity": 1, "name": "붉은 인연, 생쪽매듭", "unitPrice": 42000}
    ],
    "delivery": {"recipient": "테스트", "phone": "010-0000-0000", "address": "예시 주소"},
    "subtotal": 42000,
    "shippingFee": 3000,
    "total": 45000,
    "status": "paid",
    "source": "cart",
    "createdAt": "2026-11-14T00:00:00.000Z"
  }
]
```

**필드** 배열 원소는 [카트·배송지·주문 필드 사전](#카트-배송지와-주문)의 Order입니다. 대기·성공·실패·취소 주문이 모두 대상입니다.

**실패** 세션에 판매자 권한이 없으면 `Error`로 거절됩니다. 권한이 있고 주문이 없는 경우는 성공입니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "판매자 권한이 필요합니다."}
```

**재호출과 상태** 읽기 전용입니다. 비어 있으면 `[]`입니다. 새 주문은 목록 맨 앞에 들어가며 결제 후 재조회하면 그 주문의 상태가 갱신됩니다.

### `createProduct`

판매자가 새 작품 폼의 저장을 누르면 호출합니다. [구현 파일](../src/pages/seller/api.ts)

```ts
createProduct(input: ProductInput): Promise<Product>
```

**입력**

인자 하나에 전달하는 실제 객체입니다.

```json
{
  "name": " 새 매듭 ",
  "category": "노리개",
  "color": "빨강",
  "price": 42000,
  "stock": 5,
  "summary": "소중한 마음을 한 올씩 엮었습니다.",
  "image": "images/knot-1.svg",
  "material": "매듭실 · 장식 부자재",
  "size": "전체 길이 약 18cm (예시)",
  "shipping": "결제 후 3~5일 이내 출고",
  "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
  "hidden": false,
  "blocks": []
}
```

**성공 출력**

```json
{
  "name": "새 매듭",
  "category": "노리개",
  "color": "빨강",
  "price": 42000,
  "stock": 5,
  "summary": "소중한 마음을 한 올씩 엮었습니다.",
  "image": "images/knot-1.svg",
  "material": "매듭실 · 장식 부자재",
  "size": "전체 길이 약 18cm (예시)",
  "shipping": "결제 후 3~5일 이내 출고",
  "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
  "hidden": false,
  "blocks": [],
  "id": "00000000-0000-4000-8000-000000000002"
}
```

**필드** 등록 폼에는 [작품 필드 사전](#작품과-이야기)의 ProductInput 필드를 모두 넣습니다. 공백을 다듬은 이름과 발급한 ID가 담긴 Product를 반환합니다.

**실패** 판매자 권한 부족, 공백 이름, 빈 대표 이미지, 누락되거나 타입이 잘못된 설명 문자열·공개 여부, 범위 밖 가격·재고, 미허용 분류·색상, 잘못된 이야기 블록(중복 ID 포함) 또는 저장 실패 시 Promise가 `Error`로 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "작품 이름을 입력해 주세요."}
```

**재호출과 상태** 호출할 때마다 새 ID의 작품이 추가됩니다. 같은 내용으로 두 번 호출하면 두 작품이 생깁니다. 공개 등록한 작품은 다음 공개 목록·상세 조회에서 확인할 수 있습니다.

### `updateProduct`

판매자가 기존 작품 또는 직전에 등록한 작품의 저장을 누르면 호출합니다. [구현 파일](../src/pages/seller/api.ts)

```ts
updateProduct(id: string, input: ProductInput): Promise<Product>
```

**입력**

위치 인자를 시그니처 순서대로 이름 붙여 묶은 표기입니다.

```json
{
  "id": "product-1",
  "input": {
    "name": "붉은 인연, 생쪽매듭",
    "category": "노리개",
    "color": "빨강",
    "price": 42000,
    "stock": 5,
    "summary": "소중한 마음을 한 올씩 엮었습니다.",
    "image": "images/knot-1.svg",
    "material": "매듭실 · 장식 부자재",
    "size": "전체 길이 약 18cm (예시)",
    "shipping": "결제 후 3~5일 이내 출고",
    "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
    "hidden": true,
    "blocks": []
  }
}
```

**성공 출력**

```json
{
  "name": "붉은 인연, 생쪽매듭",
  "category": "노리개",
  "color": "빨강",
  "price": 42000,
  "stock": 5,
  "summary": "소중한 마음을 한 올씩 엮었습니다.",
  "image": "images/knot-1.svg",
  "material": "매듭실 · 장식 부자재",
  "size": "전체 길이 약 18cm (예시)",
  "shipping": "결제 후 3~5일 이내 출고",
  "care": "물과 강한 마찰을 피하고, 부드러운 천으로 가볍게 닦아주세요.",
  "hidden": true,
  "blocks": [],
  "id": "product-1"
}
```

**필드** 두 인자가 모두 필수입니다. `id`는 기존 작품 ID(string), `input`은 모든 편집 값을 포함한 ProductInput이며 부분 변경을 지원하지 않습니다. [작품 필드 사전](#작품과-이야기)

**실패** 판매자 권한 부족, 공백 이름, 빈 대표 이미지, 누락되거나 타입이 잘못된 설명 문자열·공개 여부, 범위 밖 가격·재고, 미허용 분류·색상, 잘못된 이야기 블록(중복 ID 포함) 또는 저장 실패 시 Promise가 `Error`로 거절됩니다. 대상 ID가 없을 때도 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "수정할 작품을 찾을 수 없습니다."}
```

**재호출과 상태** 입력 내용으로 같은 ID의 작품을 덮어씁니다. 숨김으로 저장하면 공개 목록·상세에서 빠지고 기존 찜에서 제거됩니다. 이미 담긴 카트 행은 삭제할 수 있습니다.

### `getQuote`

장바구니 구매는 VisitorStore의 카트에서, 바로 구매는 URL의 작품 ID·수량에서 견적 품목을 얻습니다. 주문서는 빈 카트를 별도로 표시하며, 품목이 있으면 진입 시와 수량·작품 변경 시 호출합니다. [구현 파일](../src/pages/checkout/api.ts)

```ts
getQuote(items: CartLine[]): Promise<Quote>
```

**입력**

인자 하나에 전달하는 실제 배열입니다.

```json
[
  {"productId": "product-1", "quantity": 1}
]
```

**성공 출력**

```json
{
  "items": [
    {"productId": "product-1", "quantity": 1, "name": "붉은 인연, 생쪽매듭", "unitPrice": 42000}
  ],
  "subtotal": 42000,
  "shippingFee": 3000,
  "total": 45000
}
```

**필드** 입력은 필수 CartLine 배열입니다. 견적 객체의 필수 필드는 합산 품목 `items: OrderLine[]`과 원 단위 정수 `subtotal`(상품 합계), `shippingFee`(배송비 3,000원), `total`(둘의 합)입니다. 견적에는 배송지·주문 ID·결제 상태가 없습니다. [카트·배송지·주문 필드 사전](#카트-배송지와-주문)

**실패** 빈 품목, 양의 안전한 정수가 아닌 수량, 숨김·미등록 작품, 합산 수량의 재고 초과 시 `Error`로 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "주문할 작품을 선택해 주세요."}
```

**재호출과 상태** 읽기 전용입니다. 견적은 재고를 예약하지 않으므로 작품과 수량이 바뀌면 다음 견적 및 주문 결과도 바뀔 수 있습니다.

### `createOrder`

주문서 제출 시 같은 제출에 사용할 키를 발급해 호출합니다. 생성 응답을 받은 뒤 결제만 실패하면 주문서는 그 주문 ID로 결제를 재시도합니다. [구현 파일](../src/pages/checkout/api.ts)

```ts
createOrder(input: CreateOrderInput): Promise<Order>
```

**입력**

인자 하나에 전달하는 실제 객체입니다.

```json
{
  "items": [
    {"productId": "product-1", "quantity": 1}
  ],
  "delivery": {"recipient": "테스트", "phone": "010-0000-0000", "address": "예시 주소"},
  "source": "cart",
  "requestKey": "checkout-example-1"
}
```

**성공 출력**

```json
{
  "id": "order-checkout-example-1",
  "items": [
    {"productId": "product-1", "quantity": 1, "name": "붉은 인연, 생쪽매듭", "unitPrice": 42000}
  ],
  "delivery": {"recipient": "테스트", "phone": "010-0000-0000", "address": "예시 주소"},
  "subtotal": 42000,
  "shippingFee": 3000,
  "total": 45000,
  "status": "pending",
  "source": "cart",
  "createdAt": "2026-11-14T00:00:00.000Z"
}
```

**필드** `items`, `delivery`, `source`, 문자열 재시도 키 `requestKey`는 모두 필수입니다. 키는 1~128자의 영문 대소문자·숫자·밑줄·하이픈으로 구성합니다. 같은 작품의 수량은 합산하며 이름과 단가는 생성 시점의 작품에서 복사합니다. [카트·배송지·주문 필드 사전](#카트-배송지와-주문)

**실패** 배송지가 비었거나 키가 형식에 맞지 않거나 구매 경로가 허용 목록 밖이면 거절됩니다. 기존 키에 다른 방문자 종류·배송지·구매 경로·합산 품목을 전달하면 `Error`로 거절됩니다. 빈 품목, 양의 안전한 정수가 아닌 수량, 숨김·미등록 작품, 합산 수량의 재고 초과 시 `Error`로 거절됩니다. 저장 실패도 `Error`로 거절됩니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "받는 분, 연락처, 주소를 모두 입력해 주세요."}
```

**재호출과 상태** 새 키로 호출하면 pending 주문 한 건을 저장하며 이 시점에는 재고·카트를 차감하지 않습니다. 같은 키, 같은 방문자 종류(회원 또는 비회원), 동일한 배송지 문자열·구매 경로·작품별 합산 수량이면 이미 저장된 주문을 반환합니다. 이때 현재 시세·재고로 금액을 다시 계산하지 않습니다. 결제 후라면 기존 종결 상태를 받습니다. 주문서 Hook은 현재 열린 폼에서 같은 입력으로 재시도할 때 키를 유지합니다. 새로고침하거나 새 주문서 폼에 진입하면 다음 제출에서 새 키를 발급합니다.

### `simulatePayment`

주문 생성이 성공하면 주문서가 선택한 모의결제 결과와 생성된 주문 ID로 호출합니다. 아래 성공 출력은 위 주문의 첫 성공 결제입니다. [구현 파일](../src/pages/checkout/api.ts)

```ts
simulatePayment(orderId: string, outcome: PaymentOutcome): Promise<Order>
```

**입력**

위치 인자를 시그니처 순서대로 이름 붙여 묶은 표기입니다.

```json
{"orderId": "order-checkout-example-1", "outcome": "success"}
```

**성공 출력**

```json
{
  "id": "order-checkout-example-1",
  "items": [
    {"productId": "product-1", "quantity": 1, "name": "붉은 인연, 생쪽매듭", "unitPrice": 42000}
  ],
  "delivery": {"recipient": "테스트", "phone": "010-0000-0000", "address": "예시 주소"},
  "subtotal": 42000,
  "shippingFee": 3000,
  "total": 45000,
  "status": "paid",
  "source": "cart",
  "createdAt": "2026-11-14T00:00:00.000Z"
}
```

**필드** `orderId`(string), `outcome`(string)은 필수입니다. 입력 결과 `success/failure/cancel`은 각각 `paid/failed/cancelled`로 저장됩니다. 세 경우 모두 종결된 Order를 반환합니다. [카트·배송지·주문 필드 사전](#카트-배송지와-주문)

**실패** 없는 주문, 허용 목록 밖의 결제 결과, 저장 실패 시 Promise가 `Error`로 거절됩니다. 성공 처리를 시도할 때 구매 불가·재고 부족이면 거절되며 대기 주문을 유지합니다. 사용자가 선택한 모의결제 실패·취소는 정상 이행입니다.

거절된 `Error`의 관찰 가능한 속성 예시입니다.

```json
{"name": "Error", "message": "주문을 찾을 수 없습니다."}
```

**재호출과 상태** pending에서 처음 성공할 때만 재고를 뺍니다. cart 주문은 생성 당시의 방문자 종류에 해당하는 카트에서 주문 수량만 빼고 0인 행을 삭제합니다. 예시에서 재고는 5→4개, 카트는 1→0개입니다. direct 주문은 카트를 유지합니다. 실패·취소는 재고와 카트를 유지합니다. 종결 주문에 다시 결제를 요청하면 결과 인자가 달라도 기존 주문을 반환합니다.

### `getOrderResult`

결과 페이지가 URL `#/orders/:id`에서 ID를 읽어 호출합니다. 직접 진입이나 새로고침에서도 저장된 주문을 조회합니다. [구현 파일](../src/pages/order-result/api.ts)

```ts
getOrderResult(id: string): Promise<Order | undefined>
```

**입력**

인자 하나에 전달하는 문자열입니다.

```json
"order-checkout-example-1"
```

**성공 출력**

```json
{
  "id": "order-checkout-example-1",
  "items": [
    {"productId": "product-1", "quantity": 1, "name": "붉은 인연, 생쪽매듭", "unitPrice": 42000}
  ],
  "delivery": {"recipient": "테스트", "phone": "010-0000-0000", "address": "예시 주소"},
  "subtotal": 42000,
  "shippingFee": 3000,
  "total": 45000,
  "status": "paid",
  "source": "cart",
  "createdAt": "2026-11-14T00:00:00.000Z"
}
```

**필드** 입력은 주문 ID(string, 필수)입니다. 결과의 금액·배송지·품목은 확정된 주문 스냅샷, 상태는 저장된 최신 결제 상태입니다. 현재 로컬 데모는 이 브라우저에 저장된 ID로 조회합니다. [카트·배송지·주문 필드 사전](#카트-배송지와-주문)

**실패** 타입에 맞는 입력을 받은 기본 로컬 어댑터에는 이 조회를 거절하는 업무 조건이 없습니다. ID에 해당하는 주문이 없으면 Promise가 `undefined`로 이행하며 JSON 출력이 없습니다.

**재호출과 상태** 읽기 전용입니다. 위 결제의 반환값과 동일한 주문입니다. 다시 조회해도 주문 생성·결제·차감이 발생하지 않습니다.

## HTTP 공급자 교체 위치

일곱 업무 모듈은 공통 `getApi()`를 사용합니다. 현재 `createLocalProvider()`를 선택하는 조립 지점에서 동일한 함수와 방문자 저장·변경 구독 규약을 제공하는 HTTP 공급자로 바꾸면 됩니다. 전송 도우미 `request<T>(url, init?)`는 기본 `same-origin` 자격 증명으로 fetch를 실행해 성공 응답의 JSON을 읽고, HTTP 오류 응답은 `Error`로 바꿉니다. 현재 일곱 로컬 업무 모듈에서는 HTTP 요청을 보내지 않습니다. [공급자 선택](../src/shared/api/provider.ts) · [로컬 동작](../src/shared/api/localAdapter.ts) · [HTTP 전송](../src/shared/api/http.ts)

## 백엔드 합의 필요

| 대상 | 서버 연결 전에 결정할 사항 |
|---|---|
| 공통 전송 | 업무 함수별 HTTP 경로·메서드, 경로/쿼리/본문 매핑, 쿠키 또는 토큰 등 자격 증명 전달 방식, CORS·CSRF, 상태 코드와 오류 본문을 정하고 호출자에게 보여 줄 `Error`로 변환해야 합니다. 프런트 시그니처에는 이러한 HTTP 선택 사항을 노출하지 않습니다. |
| 세션·카트 | 비회원 세션 표현, 회원 카트의 계정별 소유권, 로그인 시 비회원 카트와의 병합, 다른 탭·기기의 변경 통지 및 수량 충돌 규칙이 필요합니다. |
| 작품 공개·판매자 권한 | 공개 상세에서 숨김·미등록을 같은 부재로 취급할지, 누가 등록·수정·숨김 조회 및 주문 목록 조회를 수행할지, 소유 판매자를 어떻게 판별할지 합의합니다. 브라우저의 미리보기 파라미터만으로는 서버 접근 권한을 판단할 수 없습니다. |
| 견적·주문 재시도 | 견적 유효기간, 가격 변동·재고 경합 시 재확인, 재시도 키의 소유자·유효기간·같은 키로 다른 입력을 보냈을 때의 처리, 새로고침·응답 유실·동시 요청 후 같은 주문을 반환할 방법을 정합니다. |
| 결제 전이 | 모의결제를 대체할 승인 주체, 승인 결과 검증, 대기에서 종결로 허용할 전이와 중복 통지 처리를 정합니다. 주문 상태 반영·재고 차감·회원 카트 차감의 원자성과 비회원 브라우저 카트 반영 시점도 합의합니다. |
| 비회원 주문 결과 | 직접 URL·새로고침을 지원하면서 같은 주문을 조회할 수 있는 증명 수단(예: 주문 조회 토큰), 노출 가능한 배송 정보, 만료·권한 없음·미등록 구분을 합의합니다. 주문 ID만 아는 사람이 배송지나 전화번호를 읽지 못하도록 접근 범위를 정해야 합니다. |
