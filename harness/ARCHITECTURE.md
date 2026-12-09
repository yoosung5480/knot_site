# 프런트엔드 아키텍처

이 문서는 `knot_site/src`의 실행 구조와 import 기준을 설명한다. 업무 함수의 입력과 성공·실패 예시, 향후 HTTP 연결에 필요한 합의는 별도 명세에 있다. [API JSON 입출력 명세서](../리펙토링할_아키텍쳐/API_JSON_입출력_명세서.md)

## 실행과 데이터 소유권

`app/App.tsx`가 HashRouter 아래에 여섯 페이지와 공통 레이아웃을 연결한다. 앱 진입 시 `app/useAppBootstrap.ts`가 방문자 초기화를 시작한다. 공개 목록·상세 Hook은 각 페이지가 열리는 즉시 조회를 시작할 수 있다.

| 소유자 | 데이터와 책임 |
| --- | --- |
| `shared/visitor/store.ts`, `shared/hooks/useVisitor.ts` | 세션, 장바구니, 찜과 준비·오류 상태를 구독자에게 제공한다. 회원 카트는 회원 카트 API로 변경하고, 비회원 카트와 로컬 찜은 방문자 저장 경로를 사용한다. |
| `shared/hooks/useLayoutData.ts`, `useCart.ts` | 헤더는 방문자 상태에서 개수를 구한다. 패널은 카트 ID로 상품 요약을 조회해 현재 가격과 재고를 표시한다. |
| 페이지 Hook | 현재 라우트의 조회 상태, 결과, 폼과 이벤트를 관리한다. 상세 ID나 편집 대상이 바뀌면 이전 요청이 뒤늦게 끝나도 새 대상을 덮어쓸 수 없다. |
| 업무 API | 도메인 값과 Promise를 주고받는다. 호출자는 로컬 저장 형식이나 HTTP 세부 사항을 선택할 필요가 없다. |
| `shared/api/provider.ts` | 일곱 업무 모듈이 이곳에서 공급자를 얻는다. HTTP 연결 시 이 바인딩에 같은 함수 계약을 구현한 공급자를 연결한다. |
| 로컬 데이터 공급자 | 기존 seed·저장·검증·모의결제 구현을 사용한다. `knot-shop-v1`의 작품·주문과 `knot-visitor-v1`의 방문자 자료를 복원한다. |
| `shared/api/http.ts` | 실제 HTTP 공급자를 연결할 때 사용할 공통 전송 함수다. 업무 API의 함수 개수에는 포함하지 않는다. |

같은 브라우저·출처의 탭은 저장 변경을 받아 읽고 있는 데이터를 갱신한다. 최초 설치 시 기본 작품은 `shared/data/seedProducts.ts`에서 제공한다. 서로 다른 브라우저가 작품과 주문을 공유하려면 서버 저장소와 권한 계약이 필요하다.

## 라우트와 업무 API

| 화면 | API와 호출 시점 |
| --- | --- |
| 랜딩 | 진입 시 `shared/api/catalog.ts`로 공개 목록을 조회한다. URL 필터와 작품별 가격 공개는 이 페이지가 관리한다. |
| 상품 상세 | 진입 시 URL의 ID로 공개 상품을 요청한다. 판매자 미리보기는 `shared/api/sellerProduct.ts`를 사용한다. 찜·담기는 방문자 동작이다. |
| 판매자 | `pages/seller/api.ts`로 관리 목록·주문을 조회하고 저장한다. 기존 작품 편집 원본은 판매자 단건 조회로 읽고, 저장 전 이야기 미리보기는 폼의 블록을 사용한다. |
| 주문서 | 장바구니 또는 바로 구매 URL에서 품목을 정한다. `pages/checkout/api.ts`로 견적을 조회하고 제출할 때 주문 생성과 모의결제를 수행한다. |
| 주문 결과 | `pages/order-result/api.ts`로 URL의 주문 한 건을 읽는다. 직접 진입과 새로고침에도 같은 경로를 사용한다. |
| 없는 경로 | 해당 경로 안내 모델을 만든다. |

앱 초기화에 쓰는 `shared/api/session.ts`, 로그인한 회원의 카트를 위한 `shared/api/memberCart.ts`, 그리고 위 표의 공통 2개·페이지 전용 3개가 업무 API 전체다.

## 페이지 파일과 import 규칙

`src/pages/{page}/`에서 `{page}`는 `product-detail`, `{Page}`는 `ProductDetail`과 같은 이름을 뜻한다.

| 파일 | 접근할 수 있는 대상 | 책임 |
| --- | --- | --- |
| `index.ts` | 자신의 Page와 공개 타입 | 페이지 진입점을 명시적으로 재수출한다. |
| `{Page}Page.tsx` | 자신의 Hook·View·타입 | Hook을 실행하고 모델을 View에 건넨다. |
| `use{Page}.ts` | 자신의 타입·`./api.ts`, 공통 업무 API·방문자 동작·Hook·도메인 함수 | 라우트 입력, 요청 시점, 조회 결과, UI 이벤트를 관리한다. |
| `api.ts` (선택) | `shared/api/provider.ts`, `http.ts`, 공통 도메인 타입 | 이 페이지가 소유하는 비동기 업무 함수를 제공한다. |
| `{Page}View.tsx`와 하위 View | 자신의 타입·CSS·하위 View, `shared/ui` 및 표시용 React·라우터 요소 | 모델을 출력하고 이벤트를 콜백과 연결한다. |
| `types.ts` | 공통 타입 파일의 `import type` | View와 Hook 사이의 데이터와 콜백을 명시한다. |
| `{Page}.module.css` | 스타일 리소스 | 페이지 스타일을 제공한다. |

- **R-01, R-02, R-03** 외부는 페이지 공개 index를 참조한다. 다른 페이지의 index·내부 파일 접근, 페이지의 App 참조, `shared → pages/app` 의존성을 차단한다.
- **R-04, R-05, R-06** Page가 같은 페이지의 Hook과 최상위 View를 결합한다. View와 Hook은 서로를 import할 수 없다.
- **R-07, R-08** 업무 API·방문자 동작 호출은 Hook이 소유한다. View가 자신의 페이지 API나 공통 API를 직접 호출할 수 없다. 공통 UI·표시 도구와 CSS는 View에서 사용한다.
- **R-09, R-10** 모델은 명시적 타입으로 정의한다. 방문자 Store의 상태와 화면별 조회·입력의 수명은 앞의 소유권 표를 따른다.
- **R-11** index는 공개할 Page와 타입을 이름으로 재수출한다. 페이지 API와 편집기 등 내부 구현은 해당 페이지 안에서만 참조한다.

판매자 `DescriptionEditorView.tsx`처럼 페이지에 속하는 하위 UI와 private 구현 테스트는 해당 페이지 디렉토리에 둔다. 페이지 간 이동은 HashRouter 링크와 URL로 연결하며, 공통 타입은 `shared/domain/types.ts`에 둔다.

## 검증

`npm run check:architecture`는 실제 import 그래프와 정상·위반 사례를 검사한다. R-10의 상태 수명, 저장 실패, 탭 갱신과 결제 재시도는 동작 테스트로 확인한다. 전체 검증 명령은 `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`다. [구조 검사 코드](../tests/helpers/pageBoundaries.ts) · [구조 테스트](../tests/architecture.test.ts) · [소스 수정 규칙](../src/AGENTS.md)
