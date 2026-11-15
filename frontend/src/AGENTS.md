# Page Module 내부 의존성 규칙 v1.0

구조와 수정 흐름의 기준은 [ARCHITECTURE.md](../ARCHITECTURE.md)다. 기능과 디자인 모두 AI가 구현할 수 있으며, 개발자는 `use{Page}.ts`, `types.ts`, `shared/api`를 중심으로 기능을 읽고 수정한다. View와 CSS는 명시적 계약으로 연결된 디자인 영역으로 관리한다.

## 페이지의 기본 구조

각 `pages/{page}/`는 `index.ts`, `types.ts`, `{Page}Page.tsx`, `{Page}View.tsx`, `use{Page}.ts`, `{Page}.module.css`를 가진다. 페이지 전용 하위 View·CSS와 페이지 내부 테스트는 함께 둘 수 있다.

- `index.ts`: 공개 Page와 필요한 타입만 재수출한다.
- `{Page}Page.tsx`: 해당 Hook과 View를 결합하고 모델을 전달한다.
- `use{Page}.ts`: 상태·요청·가공·이벤트·업무 로직을 소유한다.
- `{Page}View.tsx`: 모델 출력·UI 구성·이벤트 연결을 담당한다.
- `types.ts`: 명시적 데이터·콜백 인터페이스를 정의한다. Hook의 `ReturnType`으로 계약을 만들지 않는다.
- `{Page}.module.css`: 해당 페이지 전용 스타일이다.

## 의존성 계약

1. **R-01** 외부 모듈은 페이지의 `index.ts`를 통해서만 접근한다. private 구현 테스트는 해당 페이지 안에 둔다.
2. **R-02** 페이지끼리 import하지 않는다. 다른 페이지의 index도 예외가 아니다.
3. **R-03** 페이지는 `app/App.tsx`를 import하지 않는다.
4. **R-04** 해당 Page 파일만 해당 Hook과 View를 결합한다.
5. **R-05** View는 해당 Hook을 import하지 않는다.
6. **R-06** Hook은 View에 의존하지 않는다.
7. **R-07** 공통 API·저장·업무 함수·Hook은 페이지 Hook에서 참조한다.
8. **R-08** 공통 UI는 View에서 참조한다. 표시 전용 설정·포맷 함수도 `shared/ui`에서 가져온다.
9. **R-09** types는 페이지 구현에 의존하지 않는다. 필요한 공통 타입만 `import type`으로 가져온다.
10. **R-10** 페이지 내부 상태는 페이지가 관리한다. 작품·찜·장바구니·주문 등 공유 상태는 공통 API·Store에서 관리한다.
11. **R-11** index에는 공개 API 재수출만 둔다. 업무 로직을 구현하지 않는다.

App은 페이지 공개 진입점으로 라우트와 페이지 간 상호작용을 조율한다. 데이터 요청은 각 페이지 Hook에서 직접 수행할 수 있다. `shared/`는 `pages/`나 `app/`에 의존하지 않는다. 공통 타입에 페이지별 계약을 다시 모으지 않는다.

## 변경 시 보존할 것

- 디자인 변경에서 API 입력·출력, 모델 콜백, 저장 형식을 임의로 변경하지 않는다. 계약 변경은 호출부와 함께 검토한다.
- HashRouter URL과 상세 `id`, 판매자 `id + location.key`, 주문서 `search`에 따른 재마운트를 유지한다. 키를 읽는 보조 Hook은 해당 `use{Page}.ts` 안에 둔다.
- 작품·주문 키 `knot-shop-v1`과 비회원 목록 키 `knot-visitor-v1` 및 기존 자료 호환을 유지한다. 저장 실패를 성공으로 표시하거나 원본 삭제로 우회하지 않는다.
- `shared/api/createShopApi.ts`의 공개 API와 input/output/기능 주석을 유지한다. 실제 서버·판매자 인증·결제는 아직 연결되지 않았다.
- 구조 변경으로 HTML·CSS·가격 공개·이야기 편집기 동작을 바꾸지 않는다. 시각 기준은 [DESIGN.md](../DESIGN.md)다.
- 새 의존성을 임의로 추가하지 않는다.

## 검증

`npm run check:architecture`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`를 실행한다. 의존성 검사는 Node 기반이며 ESLint 플러그인에 의존하지 않는다. import 검사만으로 R-10의 상태 소유권을 증명할 수 없으므로 코드 리뷰와 회귀 검증을 함께 수행한다. 실행하지 못한 검증은 결과 보고에 명시한다.
