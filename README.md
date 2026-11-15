# 정담은청 — 매듭 공방 프런트엔드

작품을 감상하다가 마음에 들면 구매 정보를 여는 온라인 공방 전시관입니다. 어두운 전시관 디자인, 작품별 가격 공개, 로그인 없는 찜·장바구니, 사진·글 이야기 편집기를 제공합니다. 실제 결제·공용 작품 게시용 서버·판매자 인증은 아직 연결되지 않았습니다.

[전시관 기능 추가 사용법과 개발 지점](markdowns/전시관_기능추가_사용법.md)을 보면 최신 기능을 확인할 수 있습니다. 기능과 디자인 모두 AI가 구현하고, 개발자는 기능 코드를 읽고 수정하며 디자인은 계약으로 연결된 블랙박스로 관리합니다.

## 가장 먼저 읽을 문서

1. [디렉토리 구조와 AI·인간 분업 규칙](markdowns/디렉토리구조.md): 앞으로도 유지할 구조 기준.
2. [디자인에 전달하는 엔트리와 계약](markdowns/01_디자인_전달계약.md).
3. [판매자·구매자의 요청 입력 함수와 샘플](markdowns/02_사용자요청_입력함수.md).
4. [처리 결과를 화면에 넘기는 출력 함수와 샘플](markdowns/03_처리결과_출력함수.md).

요구사항 원본은 [웹리펙토링_설계.md](markdowns/웹리펙토링_설계.md)입니다. `src/AGENTS.md`도 위 분업 경계를 유지하도록 안내합니다.

## 역할 분리

| 위치 | 담당 | 내용 |
| --- | --- | --- |
| `src/behavior/` | 인간 개발자가 감독 | 데이터 정의, 조회·저장·검증, API, 업무 컨트롤러, 화면 전달 모델 |
| `src/design/` | AI 구현·블랙박스 관리 | 레이아웃·JSX·CSS·UI 동작 |
| `src/app/` | 연결부 | 라우팅, 기능 모델을 기존 View에 전달 |

화면은 `behavior/contracts.ts`의 명시적 데이터·콜백 계약을 받습니다. 디자인에서 기능 구현·저장소를 직접 호출하지 않으며 기능은 디자인에 의존하지 않습니다. `controllers`·`state`는 React/router 어댑터이고 `api`·`domain`·`data`는 디자인과 분리됩니다.

## 실행과 검증

Node.js 22.12 이상이 필요합니다.

```bash
npm ci
npm run dev
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

배포 파일은 `dist/`입니다. 정적 호스팅에 업로드할 수 있으며 `index.html`을 파일 탐색기에서 직접 여는 방식은 지원하지 않습니다. 소스를 바꾸면 다시 빌드합니다.

## 수정 위치

| 변경할 내용 | 위치 |
| --- | --- |
| 브랜드 이름·소개 | `public/brand.js` |
| 색상·글꼴·공통 너비 | `src/design/styles/tokens.css` |
| 버튼·입력칸 스타일 | `src/design/styles/Controls.module.css` |
| 헤더·푸터 | `src/design/components/layout/` |
| 페이지 구조·CSS | `src/design/pages/` |
| 상품·주문 데이터 정의 | `src/behavior/domain/types.ts` |
| 초기 상품 | `src/behavior/data/seedProducts.ts` |
| 데이터·콜백 전달 계약 | `src/behavior/contracts.ts` |
| 사용자 입력·화면 전달 값 가공 | `src/behavior/controllers/` |
| 검증·재고·주문·모의결제 | `src/behavior/api/createShopApi.ts` |
| 저장·복원·탭 동기화 | `src/behavior/api/storage.ts` |
| 이야기 삽입·이동·페이지 | `src/behavior/lib/story.ts` |
| 기능과 디자인 연결 | `src/app/pages/`, `src/app/connectors/` |

`index.html`이 `public/brand.js`를 앱보다 먼저 읽고 `src/design/config/brand.ts`가 같은 값을 공급합니다. 배포 후 브랜드 표시만 바꿀 때는 `dist/brand.js`를 수정할 수 있습니다. 빌드의 비모듈 brand.js 안내는 이 외부 파일 구성에 따른 기존 안내입니다.

## 페이지와 기능

| URL | 기능 |
| --- | --- |
| `/#/` | 목록·필터·찜·장바구니 담기 |
| `/#/products/product-1` | 상세·수량 선택·바로 구매 |
| `/#/admin/products` | 새 상품 등록·판매자 주문 목록 |
| `/#/admin/products/product-1/edit` | 상품 수정·숨김 |
| `/#/checkout` | 장바구니 주문 |
| `/#/checkout?product=product-1&quantity=1` | 바로 구매 주문 |
| `/#/orders/주문ID` | 주문 결과 |

`HashRouter`를 사용해 정적 호스팅에서도 경로 새로고침을 지원합니다. 목록 필터는 URL 검색 파라미터로 유지합니다. 판매자 폼은 대표 사진·글/사진 설명 블록과 순서 변경을 지원하며 사진은 브라우저에서 축소합니다. 캐러셀은 자동 재생·일시 정지·동작 줄이기 설정을 지원합니다.

## API와 저장

기존 `shopApi` 메서드를 유지합니다: `getSnapshot`, `subscribe`, `listProducts`, `saveProduct`, `toggleFavorite`, `addToCart`, `setCartQuantity`, `createOrder`, `payOrder`. import 위치는 `src/behavior/api/shopApi.ts`입니다.

비회원 찜·장바구니는 `knot-visitor-v1`에 상품 ID·수량만 저장하고 작품·주문은 기존 `knot-shop-v1`에 보관합니다. 예전 찜·장바구니는 다음 저장 시 이전되므로 기존 데이터를 삭제할 필요가 없습니다. 저장 성공 후 메모리 상태를 교체하고 화면에 알립니다. 새로고침에서는 저장 상태를 복원하므로 Vite를 재시작해도 등록 상품은 남습니다. 초기 상품 수정은 기존 저장 데이터를 덮어쓰지 않습니다.

다른 기기·브라우저와 공유하지 않습니다. 같은 출처의 여러 탭은 확정한 변경을 동기화하지만 완전히 동시에 발생한 편집의 충돌 병합은 보장하지 않습니다. 주문 생성 시 가격과 배송비를 확정하고, 모의결제 성공 시 재고와 장바구니를 반영합니다. 개발 모드의 `[Mock API JSON]` 로그로 성공한 요청·응답을 볼 수 있습니다. 배송 정보에는 예시값을 사용합니다.

## 회귀 검증의 범위

`npm test`는 기존 API 규칙, 저장 복원·실패·알림, 기능/디자인 경계, 가격 숨김·작품별 선택 공개·이야기 편집기를 검사합니다. 바꾸지 않은 구매 화면의 정적 HTML 비교는 CSS Module 이름 변화를 제외하며 실제 브라우저 클릭·포커스·사진 업로드나 모바일 시각 비교를 대신하지 않습니다.

외부 배포·실제 결제 연동은 이번 리팩토링에 포함하지 않습니다.
