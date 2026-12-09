아래는 **FastAPI와 DB를 연결한 뒤의 목표 설계도**입니다. 기존 클래스와 페이지 모델은 유지하고, 각 상자에 **`소속 · 통신 책임`** 두 가지를 표시했습니다.

| 마킹 | 의미 |
|---|---|
| `pages · 프런트 내부` | Agent가 페이지별로 확장하는 화면 모델입니다. 입력·필터·미리보기·로딩 상태를 관리하고, 서버 작업이 필요하면 `shared/api`의 공개 메서드를 호출합니다. |
| `shared · 프런트 내부` | 여러 페이지가 공유하는 상태·타입·UI 모델입니다. 예를 들어 `ShopState`는 서버에서 받은 상품을 담지만, 이 객체를 조립하고 구독하는 일은 프런트 책임입니다. |
| `shared · 백엔드 요청` | 실제 HTTP 요청을 소유하는 경계입니다. 기존 구조에서는 `shared/api`의 `ShopApi`가 이 역할을 맡습니다. |
| `shared · 요청/응답 계약` | HTTP로 주고받는 데이터 형식입니다. `Product`는 서버가 반환하는 데이터이고, 요청을 실행하는 객체는 `ShopApi`입니다. |

여기서 **`shared`의 ‘불변’은 페이지를 추가해도 공통 계약을 안정적으로 유지한다는 뜻**으로 사용했습니다. `ShopState.products`의 값은 계속 바뀔 수 있습니다.

## 1. 구매자·판매자 전체

```mermaid
classDiagram
    direction TB

    class BuyerPages["구매 페이지 모델들"] {
        <<pages · 프런트 내부>>
        LandingModel
        ProductDetailModel
        CheckoutModel
        OrderResultModel
    }
    class SellerModel {
        <<pages · 프런트 내부>>
        form
        editor
        save()
    }
    class CartModel {
        <<shared · 프런트 내부>>
        lines
        total
        changeQuantity()
    }
    class ShopState {
        <<shared · 프런트 내부>>
        products
        favorites
        cart
        orders
    }
    class ShopApi {
        <<shared · 백엔드 요청>>
        상품 조회와 저장
        주문 생성과 조회
    }
    class ProductInput {
        <<shared · 요청 계약>>
    }
    class Product {
        <<shared · 응답 계약>>
    }
    class Order {
        <<shared · 응답 계약>>
    }
    class FastAPI {
        <<backend>>
    }
    class DB {
        <<database>>
    }

    BuyerPages --> ShopState : useShop으로 읽기
    SellerModel --> ShopState : 상품과 주문 읽기
    CartModel --> ShopState : 상품과 장바구니 읽기
    BuyerPages ..> ShopApi : 조회 또는 구매 요청
    SellerModel ..> ShopApi : 상품 저장 요청
    ShopApi --> FastAPI : HTTP
    FastAPI --> DB : 조회와 저장
    ShopApi ..> ProductInput : 요청에 담음
    ShopApi ..> Product : 상품 응답을 받음
    ShopApi ..> Order : 주문 응답을 받음
    ShopApi --> ShopState : 확정된 결과 반영
```

`구매 페이지 모델들`은 그림에서 네 모델을 모아 표시한 상자입니다. 새 상위 클래스를 만드는 설계는 아닙니다. 또한 **`CartModel`의 위치는 `shared`**입니다. 장바구니는 특정 페이지에 속하지 않고 공통 레이아웃에서 열리기 때문입니다.

**오늘 구현할 경계는 상품 조회·등록·수정**입니다. 아래 구매자 그림에는 이후의 주문 서버화까지 표시했습니다. 비회원 찜·장바구니는 브라우저에 유지할 수 있습니다. 비회원도 서버 상품을 조회할 수 있으므로 두 선택은 서로 독립적입니다.

## 2. 구매자 관점

```mermaid
classDiagram
    direction TB

    class LandingModel {
        <<pages · 프런트 내부>>
        필터와 전시 목록
    }
    class ProductDetailModel {
        <<pages · 프런트 내부>>
        선택 수량과 이야기 페이지
    }
    class CheckoutModel {
        <<pages · 프런트 내부>>
        배송지 입력과 제출 상태
    }
    class OrderResultModel {
        <<pages · 프런트 내부>>
        결과 문구
    }
    class CartModel {
        <<shared · 프런트 내부>>
        표시할 행과 합계
    }
    class CartLine {
        <<shared · 비회원 로컬 상태>>
        productId
        quantity
    }
    class ShopApi {
        <<shared · 백엔드 요청>>
        상품 조회
        주문 생성과 조회
    }
    class Product {
        <<shared · 상품 응답>>
    }
    class Order {
        <<shared · 주문 응답>>
    }
    class OrderLine {
        <<shared · 주문 응답의 일부>>
        productId
        quantity
        name
        unitPrice
    }
    class DeliveryInfo {
        <<shared · 주문 요청과 응답>>
    }

    LandingModel --> Product : 필터링해 표시
    ProductDetailModel --> Product : 상세 표시
    CartModel --> CartLine : 담은 ID와 수량
    CartModel --> Product : 현재 상품 정보 결합
    ShopApi ..> Product : 서버에서 조회
    CheckoutModel --> DeliveryInfo : 입력 중인 배송지
    CheckoutModel ..> ShopApi : 품목과 배송지 제출
    ShopApi ..> Order : 서버가 확정한 주문
    Order *-- OrderLine : 주문 당시 품목
    Order *-- DeliveryInfo : 주문에 기록한 배송지
    OrderResultModel --> Order : 결과 표시
```

- **상품을 볼 때** 서버에서 받아야 하는 것은 `Product`입니다. 목록의 필터, 가격 표시 여부, 상세 화면에서 선택한 수량은 각 `pages` 모델이 만듭니다.
- **장바구니를 열 때**는 비회원이 담아 둔 `CartLine`과 이미 조회한 `Product`로 `CartModel`을 조립합니다. 이 동작만을 위해 서버가 화면 모델을 반환할 필요는 없습니다.
- **주문을 서버화할 때**는 `CheckoutModel`이 상품 ID·수량·배송지를 `ShopApi`에 전달합니다. 가격·재고를 확인하고 `Order`를 확정하는 주체는 백엔드입니다. 따라서 Agent가 주문서 화면의 배치를 바꿔도 주문 금액의 확정 규칙은 바뀌지 않습니다.

## 3. 판매자 관점 — 오늘 작업의 중심

```mermaid
classDiagram
    direction TB

    class SellerModel {
        <<pages · 프런트 내부>>
        form
        editor
        storyPages
        products
        orders
        savedId
        save()
    }
    class SellerEditorModel {
        <<pages · 프런트 내부>>
        draggingId
        preview
        previewPage
    }
    class ProductInput {
        <<shared · 상품 저장 요청>>
        name
        price
        stock
        image
        hidden
        blocks
    }
    class DescriptionBlock {
        <<shared · 요청과 응답의 일부>>
        id
        type
        content
        align
        width
    }
    class Product {
        <<shared · 상품 응답>>
        id
    }
    class Order {
        <<shared · 주문 응답>>
    }
    class ShopApi {
        <<shared · 백엔드 요청>>
        판매자 상품 조회
        saveProduct()
    }
    class FastAPI {
        <<backend>>
        판매 권한 확인
        상품 검증과 저장
    }

    SellerModel *-- SellerEditorModel : editor
    SellerModel --> ProductInput : form 편집 초안
    ProductInput *-- DescriptionBlock : blocks
    SellerModel ..> DescriptionBlock : storyPages로 묶어 미리보기
    ProductInput <|-- Product : 기존 타입 관계에 id 추가
    SellerModel --> Product : 저장된 목록과 수정 원본
    SellerModel --> Order : 판매자 주문 목록
    SellerModel ..> ShopApi : save 콜백
    ShopApi ..> ProductInput : 저장 요청 본문
    ShopApi --> FastAPI : 등록 또는 수정
    ShopApi ..> Product : 저장된 상품을 응답으로 받음
```

판매자 그림에서 **`DescriptionBlock`은 `shared`에 두고, `storyPages`는 `pages/seller`에 두는 이유**가 확장 기준을 잘 보여 줍니다. 글·사진·페이지 구분의 **저장 형식**은 판매자 편집기, 구매자 상세, 백엔드가 함께 이해해야 합니다. 반면 **미리보기를 몇 번째 장에서 열지, 드래그 중 어디를 강조할지**는 판매자 화면에서 독립적으로 바꿀 수 있습니다.

| 판매자 행동 | Agent가 주로 작업할 위치 | 백엔드 요청 시점 |
|---|---|---|
| 폼 배치 변경, 미리보기 탭 추가 | `pages/seller` | 없음 |
| 작품 이름 입력, 이야기 블록 순서 변경 | `pages/seller`에서 `form` 갱신 | 저장 전까지 없음 |
| 기존 상품을 직접 URL로 열어 수정 | `pages/seller`가 로딩·초안 초기화 담당, `shared/api`가 조회 담당 | 수정 원본이 필요할 때 |
| 신규 등록 또는 수정 저장 | `pages/seller`가 `save()` 호출, `shared/api`가 `ProductInput` 전송 | 저장 버튼을 누를 때. 서버가 반환한 `Product.id`와 확정 값을 반영 |
| 새로운 이야기 블록 종류 추가 | `shared/domain` 계약, 사용하는 페이지, 백엔드 검증 | 요청·응답 형식 자체가 달라지는 변경 |

**Agent의 페이지 확장 기준**은 이렇습니다. **기존 데이터로 새로운 화면이나 조작을 만들 수 있으면 `pages`에서 끝냅니다. 여러 페이지가 공유할 데이터 형식이 달라지거나 서버가 새 사실을 확정해야 하면 `shared` 계약과 FastAPI를 함께 변경합니다.** 이 기준이면 페이지가 늘어나도 각 페이지에 HTTP 호출과 DB 규칙이 흩어지지 않습니다.