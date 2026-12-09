# 정담은청 — 매듭 공방 전시관

작품을 감상하다가 마음에 들면 구매 정보를 여는 React 프런트엔드입니다. 어두운 전시관 디자인, 작품별 가격 공개, 로그인 없는 찜·장바구니, 사진·글 이야기 편집기를 제공합니다. 실제 결제·공용 작품 저장 서버·판매자 인증은 아직 연결되지 않았습니다.

페이지별 수정 위치와 import 규칙은 아키텍처 문서에서, 함수별 인자·반환값·실패 및 재호출 동작은 API 명세서에서 확인할 수 있습니다. [아키텍처](harness/ARCHITECTURE.md) · [소스 수정 규칙](src/AGENTS.md) · [API JSON 입출력 명세서](리펙토링할_아키텍쳐/API_JSON_입출력_명세서.md)

## 실행과 검증

Node.js 22.12 이상이 필요합니다.

```bash
npm ci
npm run dev
npm run check:architecture
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

`npm test`는 `tests/*.test.ts`와 `src/pages/*/*.test.ts`를 실행합니다. 특정 공통 기능만 확인할 수도 있습니다.

```bash
node --experimental-strip-types --test tests/shopApi.test.ts
node --experimental-strip-types --test tests/storage.test.ts tests/visitorStorage.test.ts
```

배포 파일은 `dist/`입니다. 정적 호스팅에 업로드하며 소스를 변경하면 다시 빌드합니다. 파일 탐색기에서 index.html을 직접 여는 방식은 지원하지 않습니다.

## 구조와 수정 위치

각 `src/pages/{page}/`는 index·types·Page·View·Hook·CSS를 기본으로 갖는 독립 Page Module입니다. Page가 Hook의 모델을 View에 전달하며 페이지는 서로 import하지 않습니다. App은 페이지의 index만 참조합니다.

| 변경할 내용                        | 위치                                                   |
| ---------------------------------- | ------------------------------------------------------ |
| URL·페이지 구성                    | `src/app/App.tsx`                                      |
| 페이지 데이터·콜백 계약            | `src/pages/{page}/types.ts`                            |
| 사용자 입력·요청·상태·화면 전달 값 | `src/pages/{page}/use{Page}.ts`                        |
| 페이지 레이아웃·CSS                | `src/pages/{page}/{Page}View.tsx`, `{Page}.module.css` |
| 공통 작품·주문 타입·검증           | `src/shared/domain/`                                   |
| 공개 목록·상세, 판매자 단건, 세션·회원 카트 | `src/shared/api/` |
| 판매자 관리, 주문서, 주문 결과 | 해당 페이지의 `api.ts` |
| 작품 저장·재고·주문·모의결제 규칙  | `src/shared/api/createShopApi.ts`                      |
| 브라우저 자료 복원·탭 동기화 | `src/shared/api/storage.ts`, `src/shared/visitor/storage.ts` |
| 초기 작품                          | `src/shared/data/seedProducts.ts`                      |
| 세션·카트·찜 초기화 및 구독 | `src/app/useAppBootstrap.ts`, `src/shared/visitor/`, `src/shared/hooks/useVisitor.ts` |
| 이야기 가공·이미지 처리            | `src/shared/lib/`                                      |
| 헤더·푸터·장바구니·작품 카드       | `src/shared/ui/`                                       |
| 색상·글꼴·공통 너비                | `src/shared/ui/styles/tokens.css`                      |
| 버튼·입력칸 스타일                 | `src/shared/ui/styles/Controls.module.css`             |
| 브랜드 이름·소개                   | `public/brand.js`                                      |

실제 브랜드 값은 `public/brand.js`의 `window.SHOP_BRAND`에 선언합니다. index.html이 먼저 읽고 `src/shared/ui/config/brand.ts`가 타입과 읽기 인터페이스를 제공합니다. 배포 후 표시 문구만 바꿀 때는 배포된 brand.js를 수정할 수 있습니다.

## 페이지와 URL

| 모듈             | URL                                        | 기능                                 |
| ---------------- | ------------------------------------------ | ------------------------------------ |
| `landing`        | `/#/`                                      | 목록·필터·찜·가격 공개·장바구니 담기 |
| `product-detail` | `/#/products/product-1`                    | 상세·이야기·수량·바로 구매           |
| `seller`         | `/#/admin/products`                        | 새 작품 등록·이야기 편집·주문 목록   |
| `seller`         | `/#/admin/products/product-1/edit`         | 작품 수정·숨김                       |
| `checkout`       | `/#/checkout`                              | 장바구니 주문                        |
| `checkout`       | `/#/checkout?product=product-1&quantity=1` | 바로 구매 주문                       |
| `order-result`   | `/#/orders/주문ID`                         | 주문 결과                            |
| `not-found`      | 그 밖의 경로                               | 없는 페이지 안내                     |

HashRouter로 정적 호스팅의 경로 새로고침을 지원합니다. 목록 필터는 URL 검색 파라미터로 유지합니다. 판매자 이야기 편집기는 글·사진·페이지 구분 삽입과 순서·정렬·폭 변경을 지원하며 사진은 브라우저에서 처리합니다. 참고 전시 사진은 색감·여백의 기준이며 웹 자산으로 사용하지 않습니다.

## API와 데이터 흐름

앱 진입 시 방문자 Store가 세션·카트·찜을 준비합니다. 각 페이지 Hook은 필요한 업무 API를 비동기로 호출합니다. 공개 상세는 방문자 초기화와 병렬로 한 작품을 요청합니다. 판매자는 편집 대상의 원본, 주문 결과는 URL에 해당하는 주문 한 건을 가져옵니다.

```text
/#/products/:id → useProductDetail → getPublicProduct(id) → 상세 모델 → ProductDetailView
/#/checkout → useCheckout → getQuote → 제출 시 createOrder → simulatePayment → 주문 결과 URL
```

기본 공급자는 seed와 브라우저 저장소에서 데이터를 읽고 씁니다. HTTP 공급자로 전환할 때는 업무 함수의 Promise 계약을 유지하고 `src/shared/api/provider.ts`의 공급자 바인딩을 교체합니다. 함수 인덱스에는 7개 모듈의 16개 업무 함수와 호출자가 있습니다. [API JSON 입출력 명세서](리펙토링할_아키텍쳐/API_JSON_입출력_명세서.md)

## 실제 저장 위치와 한계

로컬 데모는 **방문자 브라우저의 localStorage**에 자료를 저장합니다.

| 저장 키           | 내용                                  |
| ----------------- | ------------------------------------- |
| `knot-shop-v1`    | 작품·주문                             |
| `knot-visitor-v1` | 찜의 작품 ID, 장바구니의 작품 ID·수량 |

새로고침·개발 서버 재시작 후에도 같은 브라우저·출처에서 저장 자료를 읽습니다. 초기 작품을 수정해도 이미 저장된 작품을 덮어쓰지 않습니다. 기존 찜·장바구니 형식도 호환하며 저장 성공 후 공유 상태를 교체하고 화면에 알립니다. 개발자 도구 Application/Storage에서 두 키를 확인할 수 있습니다.

다른 기기·브라우저·출처와 자료를 공유하지 않습니다. 사이트 데이터 삭제·시크릿 세션 종료 등으로 목록이 사라질 수 있습니다. 같은 출처의 탭은 순차 변경을 동기화하지만 동시 편집 충돌 병합은 보장하지 않습니다. 서버 DB나 영구 주문 기록을 대신하지 않습니다.

주문 생성 시 금액·배송비를 확정하고 **모의결제** 성공 시 재고·장바구니를 반영합니다. 실제 결제 승인·공용 작품 게시·판매자 인증은 별도 연동이 필요합니다. 현재 배송 정보에는 예시값을 사용하세요.

## 검증 범위

`npm run check:architecture`는 Node 기반으로 페이지 공개 진입점·모듈 경계·역방향 의존성과 위반 사례를 확인합니다. 상태 소유권은 코드 리뷰와 행동 검증도 필요합니다.

`npm test`는 API·저장 복원·실패·비회원 목록·이야기 처리·페이지 출력·아키텍처의 회귀를 검사합니다. 정적 HTML·스타일 비교는 브라우저 클릭·포커스·사진 업로드·모바일 시각 검증을 대신하지 않습니다.
