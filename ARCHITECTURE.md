# Page Module 아키텍처

페이지 하나를 독립적인 구현·수정·테스트 단위로 관리한다. 기능을 수정할 때는 해당 페이지의 `types.ts`와 `use{Page}.ts`부터 읽고, 공통 조회·저장 규칙은 `src/shared/api/`에서 수정한다. 레이아웃과 CSS는 해당 View·CSS 영역에서 관리한다.

## 디렉토리와 책임

```text
src/
├── main.tsx                         # React 시작점·공통 CSS
├── app/App.tsx                      # HashRouter·페이지 구성
├── pages/
│   ├── landing/                     # 목록·필터·찜·가격 공개
│   ├── product-detail/              # 상세·이야기·수량·바로 구매
│   ├── seller/                      # 작품·이야기 편집·주문 목록
│   ├── checkout/                    # 배송·주문 생성·모의결제
│   ├── order-result/                # 주문 결과 조회
│   └── not-found/                   # 없는 경로 안내
└── shared/
    ├── api/                         # shopApi·업무 규칙·저장 어댑터
    ├── domain/                      # 공통 타입·검증
    ├── data/                        # 최초 실행용 seedProducts
    ├── hooks/                       # 공유 구독·장바구니·피드백
    ├── lib/                         # 이야기·이미지·오류 처리
    ├── types.ts                     # CartModel·LayoutData 등 공통 계약
    └── ui/
        ├── cart/                    # 공통 장바구니
        ├── layout/                  # 헤더·푸터·레이아웃
        ├── carousel/                # 캐러셀
        ├── dialog/                  # 대화상자
        ├── product-card/            # 작품 카드
        ├── story/                   # 이야기 출력
        ├── config/brand.ts          # 브랜드 설정의 타입·읽기
        ├── lib/format.ts            # 표시용 금액·자산 경로
        └── styles/                 # 토큰·공통 CSS·컨트롤
```

공통 UI는 `shared/ui/<컴포넌트>/`에 둔다. 실제 브랜드 값은 `public/brand.js`에 선언하며 `index.html`이 앱보다 먼저 읽는다.

각 페이지는 다음 여섯 파일을 기본으로 가진다. `{page}`는 `product-detail`, `{Page}`는 `ProductDetail`처럼 표기한다.

```text
{page}/
├── index.ts
├── types.ts
├── {Page}Page.tsx
├── {Page}View.tsx
├── use{Page}.ts
└── {Page}.module.css
```

판매자의 `DescriptionEditorView.tsx`, `StoryEditor.module.css`처럼 페이지 전용 하위 UI를 추가할 수 있다. 외부에 공개하지 않으며 같은 View 의존성 규칙을 따른다. 편집기의 선택·드래그 등 상태와 동작은 `useSeller.ts`가 소유하고 types의 계약으로 전달한다. private 구현 테스트도 페이지 폴더에 둔다.

## 파일별 의존성

화살표는 왼쪽 파일이 오른쪽 파일을 import한다는 뜻이다.

```mermaid
flowchart TD
    App[app/App.tsx] --> Index[page/index.ts]
    Index --> Page[PagePage.tsx]
    Index -. 타입 공개 .-> Types[types.ts]
    Page --> Hook[usePage.ts]
    Page --> View[PageView.tsx]
    Hook --> Types
    Hook --> Logic[shared API·Hook·업무 함수]
    View --> Types
    View --> CSS[Page.module.css]
    View --> UI[shared UI·표시 도구]
    Types -. 공통 타입 .-> Common[shared 타입]
```

| 파일                | 책임                            | 참조 대상                         |
| ------------------- | ------------------------------- | --------------------------------- |
| `index.ts`          | 페이지 공개 진입점              | 해당 Page, 공개할 타입            |
| `{Page}Page.tsx`    | Hook과 View 결합·모델 전달      | 해당 Hook·View                    |
| `use{Page}.ts`      | 상태·가공·요청·이벤트·업무 로직 | 해당 types, 공통 API·함수·Hook    |
| `{Page}View.tsx`    | UI·출력·이벤트 연결             | 해당 types·CSS, 공통 UI·표시 도구 |
| `types.ts`          | 명시적 데이터·콜백 계약         | 필요한 공통 타입만                |
| `{Page}.module.css` | 페이지 스타일                   | CSS 내부 의존성만                 |

React Hook과 라우터의 상태·탐색 기능은 Hook에서 사용한다. `Link` 같은 UI 컴포넌트는 View에서 사용할 수 있다. 표시용 금액 함수·브랜드 설정도 `shared/ui`의 도구다. View에서 API·저장소·업무 Hook을 직접 호출하지 않는다.

## R-01~R-11 계약

| 규칙 | 계약                                                                           | 수준      |
| ---- | ------------------------------------------------------------------------------ | --------- |
| R-01 | 외부에서 페이지를 참조할 때 해당 index만 사용한다.                             | 필수      |
| R-02 | 페이지끼리 직접 import하지 않는다. 다른 페이지 index도 포함한다.               | 필수      |
| R-03 | 페이지는 App을 import하지 않는다.                                              | 필수      |
| R-04 | 해당 Page 파일만 Hook과 View를 결합한다.                                       | 필수      |
| R-05 | View는 해당 Hook을 import하지 않는다.                                          | 필수      |
| R-06 | Hook은 View에 의존하지 않는다.                                                 | 필수      |
| R-07 | 공통 함수·Hook·API는 페이지 Hook에서 참조한다.                                 | 기본 원칙 |
| R-08 | 공통 UI는 View에서 참조한다.                                                   | 기본 원칙 |
| R-09 | types는 페이지 구현에 의존하지 않는다.                                         | 필수      |
| R-10 | 페이지 상태는 페이지가 소유하고 공유 상태만 상위 계층·공통 Store에서 관리한다. | 기본 원칙 |
| R-11 | index는 공개 API만 재수출한다.                                                 | 필수      |

공통 모듈은 페이지나 App에 의존하지 않는다. 페이지별 모델을 `shared/types.ts`에서 모아 재수출하지 않는다. types는 Hook의 `ReturnType` 대신 명시적 인터페이스를 사용한다.

App은 공개 인터페이스로 라우팅과 페이지 간 상호작용을 조율한다. 각 페이지는 공통 `shopApi`·`useShop`으로 공유 자료에 접근할 수 있으며 모든 요청을 App에서 중계하지 않는다. 공통 장바구니·레이아웃 같은 페이지 외 UI 조합은 `shared/ui`에서 공통 Hook과 연결한다.

## 기능을 읽고 수정하는 순서

1. App에서 URL에 대응하는 페이지를 찾는다.
2. index에서 공개 범위, types에서 데이터·콜백을 확인한다.
3. `use{Page}.ts`에서 입력 이벤트·API 호출·화면 모델을 읽는다.
4. 공통 업무 규칙은 `shared/api/createShopApi.ts`, 타입은 `shared/domain/types.ts`, 저장은 `shared/api/storage.ts`에서 수정한다.
5. 같은 모델 계약을 유지하면 Page가 기존 View에 그대로 전달한다. 계약 변경 시 types·Hook·호출부를 함께 수정한다.

목록의 장바구니 입력이 전달되는 흐름은 다음과 같다.

```text
LandingView 이벤트 → LandingModel.addToCart(productId)
→ useLanding → shopApi.addToCart
→ 저장 성공·공유 상태 변경·구독자 알림
→ useShop → useLanding이 새 모델 반환
→ LandingPage가 LandingView에 model 전달
```

`src/pages/landing/useLanding.ts` 내부의 기존 입력 처리 예시다. `perform`은 같은 Hook에서 `useFeedback()`으로 얻으며 실패 메시지도 처리한다.

```ts
import { shopApi } from "../../shared/api/shopApi";

function addToCart(id: string) {
  void perform(
    () => shopApi.addToCart(id),
    "장바구니에 담았습니다. 상단 장바구니에서 확인해 주세요.",
  );
}
```

모델을 화면에 전달하는 진입점은 Page다. View의 내부 레이아웃을 읽지 않고도 types의 필드·콜백으로 기능을 수정할 수 있다.

```tsx
// src/pages/landing/LandingPage.tsx
import { useLanding } from "./useLanding";
import { LandingView } from "./LandingView";

export function LandingPage() {
  const model = useLanding();
  return <LandingView model={model} />;
}
```

API 결과만 확인하려면 Vite 앱 안에 다음 함수를 두고 이벤트 등에서 호출한다. import는 위 useLanding 파일 기준이다.

```ts
import { shopApi } from "../../shared/api/shopApi";

async function inspectShop() {
  const products = await shopApi.listProducts();
  const { orders, cart, favorites } = shopApi.getSnapshot();
  console.log({ products, orders, cart, favorites });
}
```

API 필드와 JSON 입력·출력 예시는 `shared/api/createShopApi.ts`의 `## input`, `## output`, `## 기능` 주석에 있다. 독립 Node 테스트는 `tests/shopApi.test.ts`처럼 API에 테스트용 저장 어댑터를 주입한다.

## 저장 위치와 현재 한계

| 대상                 | 실제 저장 위치                                     | 구현 파일                                          |
| -------------------- | -------------------------------------------------- | -------------------------------------------------- |
| 작품·주문            | 방문자 브라우저·출처의 localStorage `knot-shop-v1` | `shared/api/storage.ts`                            |
| 비회원 찜·장바구니   | 같은 localStorage `knot-visitor-v1`                | `shared/api/storage.ts`                            |
| 최초 작품 자료       | 빌드에 포함되는 `shared/data/seedProducts.ts`      | 저장 자료가 없을 때 초기화                         |
| 화면이 구독하는 상태 | 브라우저 메모리의 공통 shopApi                     | `shared/api/shopApi.ts`, `shared/hooks/useShop.ts` |

프로젝트 JSON·CSV에 요청을 쓰는 서버는 없다. storage.ts는 저장 구현 코드의 주소이며 사용자 데이터 파일 주소가 아니다. 개발 서버를 종료해도 localStorage는 남으며 개발자 도구 Application/Storage에서 현재 출처의 두 키를 확인할 수 있다.

서로 다른 기기·브라우저·출처는 자료를 공유하지 않는다. 사이트 데이터 삭제·시크릿 세션 종료 등으로 사라질 수 있으며 영구 DB가 아니다. 같은 출처의 탭은 순차 변경을 동기화하지만 동시 수정 충돌 병합은 보장하지 않는다. 판매자 인증·실제 결제 승인도 연결되지 않았다.

서버로 확장할 때는 기존 API의 입력·출력·실패 계약과 구독 갱신을 유지하며 `shared/api` 구현·저장 어댑터부터 검토한다. 서버의 공용 저장·권한·결제 검증은 별도 구현이 필요하다.

## 보존·검증 기준

- URL, HTML·CSS·전시 디자인, 작품별 가격 공개·이야기 편집 기능을 유지한다.
- 상세 `id`, 판매자 `id + location.key`, 주문서 `search` 기반 재마운트를 유지한다. 키를 읽는 보조 Hook은 각 usePage 파일에 둔다.
- API 시그니처·주석, 저장 키·호환·실패 처리, 결제 재시도 동작을 유지한다.
- private 구현 테스트는 페이지에 함께 두고 공통 테스트 도구는 페이지 구현을 import하지 않는다.
- `npm run check:architecture`는 Node 의존성 그래프 검사로 소스와 위반 사례를 검사한다. 새 ESLint 의존성을 추가하지 않는다.
- `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`로 회귀를 확인한다. R-10 상태 소유권은 import 검사 외에 코드 리뷰·행동 검증으로 확인한다.
- 정적 HTML·스타일 검사는 브라우저 클릭·포커스·업로드·모바일 시각 검증을 대신하지 않는다. 검증 결과는 실제 실행에 근거해 보고한다.

## 이번 리팩토링 검증 결과

2026-11-15 기준이다.

- 기존 연결부·전역 페이지 계약을 정리하고 여섯 페이지의 상태·타입·View·CSS를 모듈 안에 모았다. 주문 결과도 독립 페이지로 분리했다.
- API·도메인·초기 데이터·공통 업무 함수 9개 파일은 이동 전 원문과 동일하다. 기존 API의 JSON 설명 주석도 유지했다.
- 저장 자료가 없을 때의 초기화, 손상 자료 보존, 이미지 입력 거부, 중복 결제 방지는 기존 호환·실패 처리로 유지했다. 새로운 우회 처리나 의존성은 추가하지 않았다.
- `npm test`: **72개 통과**, 그중 구조·의존성 검사 **35개**. 이전 HTML과 CSS 비교, 가격 공개·편집기 잠금·라우트별 초기화 키·저장 실패·탭 동기화 등을 포함한다.
- `npm run typecheck`, `npm run lint`, `npm run build`, `git diff --check`: 통과.
- 계획과 구현을 별도로 검토했으며 차단할 문제를 발견하지 못했다. 브라우저 클릭·드래그·포커스·실제 사진 업로드·모바일 시각 검증은 수행하지 않았다.
