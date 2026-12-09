# 하네스 데이터 계약

`agent_data_sample.py`는 Pydantic v2 모델 선언과 `SAMPLE_READER_OUTPUT` 한 개만 담는다. 함수·커스텀 validator·SDK 호출·파일 입출력·실행 루프가 없다. 기존 `run_agent.py`에 연결하는 작업은 포함하지 않는다.

## 계층과 전달 방향

```text
ReaderTask                         사용자 요청 + 문서 내용 + 디렉토리 구조
  ↓ reader
ReaderOutput
  ├─ shared_goal: SharedGoal       이번 요청 전체의 목표·완료 기준·보존 규칙
  │   └─ api_contracts[]: ApiContract
  │       ├─ contract_id / version / rules
  │       ├─ error: JsonContract   공통 오류 JSON
  │       └─ endpoints[]: ApiEndpoint
  │           ├─ method / path / auth / success_status / error_statuses
  │           └─ request / response: JsonContract
  │               └─ json_schema / example_json
  ├─ jobs[]: CodingJob             번호순 작업·담당 영역·수정 범위·점검 기준
  └─ assumptions / questions       적용한 가정 / 착수를 막는 미해결 질문
  ↓ 하네스가 한 단계씩 선택
CoderTask
  ├─ shared_goal                  같은 공통 목표와 계약 버전
  ├─ job                          이번 단계 하나
  ├─ references[]: ReferenceContent
  └─ previous_results[]: CoderOutput
  ↓ 해당 영역의 coder
CoderOutput
  ├─ job_index / status / changed_files_claimed
  ├─ checks[]: CheckResult         각 완료 기준의 결과와 증거
  └─ handoff / context_update_proposal / blockers
```

`Task`는 reader와 coder 입력에 공통인 요청 ID·아키텍처·현재 context를 묶는다. reader에는 파일 경로를 선정할 정보만 주고, coder에는 이번 단계에 필요한 내용만 `ReferenceContent`로 제공한다. `target_dir`와 `allowed_write_paths`는 저장소 루트 기준이며, 실제 경로 접근 제한은 실행 하네스의 책임이다. `cwd` 설정만으로 읽기·쓰기 격리가 보장되지는 않는다.

## 공통 JSON을 먼저 확정하기

공통 계약은 `context_update_proposal` 같은 설명문과 분리했다. 두 coder는 동일한 `shared_goal.api_contracts`에서 계약 ID·버전을 참조한다. endpoint별 요청·응답에는 실제 JSON Schema와 JSON 예시가 있고, 인증·배송 상태의 의미는 `rules`에 둔다. 요청 계약의 `path`·`query`·`body`는 HTTP 요청의 각 부분을 나타내는 포장 키다. 예를 들어 `{"body":{"phone":"01012345678"}}`의 실제 HTTP body는 `{"phone":"01012345678"}`다. bearer 헤더는 `auth`로 별도 정의한다.

`json_schema`와 `example_json`은 JSON을 직렬화한 문자열이다. 임의 키가 필요한 JSON Schema를 자유로운 `dict`로 모델에 넣지 않아, 기존 Codex strict structured output의 객체 폐쇄 조건(`additionalProperties: false`)을 유지한다. 타입·중첩·필수 필드·null 허용 여부는 문자열 안의 JSON Schema가 정의한다. 문자열의 JSON 구문, 스키마 유효성, 예시의 스키마 일치는 이 선언 파일에서 검사하지 않는다.

API 변경이 없는 프런트 전용 요청은 `api_contracts=[]`, `api_contract_ids=[]`와 작업 하나로 표현한다. 계약을 바꿔야 한다면 reader가 새 버전과 영향받는 작업을 다시 계획한다. coder 한쪽에서 임의로 변경하지 않는다.

## 순서와 점검

`index`는 1부터 시작하는 중복 없는 연속 번호다. 모든 작업을 직렬로 수행하므로 별도 의존성 그래프는 두지 않았다. 순서는 reader가 요청에 따라 정한다. 샘플은 다음과 같다.

| 번호 | 담당 | 단계 | 통과 조건 |
| --- | --- | --- | --- |
| 1 | frontend | implementation | 확정 JSON fixture로 UI 구현과 자체 점검 |
| 2 | backend | implementation | 같은 계약으로 API 구현과 자체 점검 |
| 3 | frontend | integration | 두 결과를 받아 실제 서버 연결과 전체 흐름 점검 |

점검은 해당 coder의 작업 안에 포함한다. 프런트·백엔드 이외의 점검 에이전트를 추가하지 않는다. 요청이 백엔드 우선이라면 1·2번 담당을 바꿀 수 있고, 프런트만 필요하면 한 단계로 끝낼 수 있다.

하네스는 착수 전에 `questions=[]`인지, 번호·계약 참조·수정 범위가 유효한지 확인해야 한다. 다음 단계로 넘어가기 전에는 해당 작업의 `status=completed`, `blockers=[]`뿐 아니라 **모든 완료 기준에 대응하는 `checks`가 있고 전부 `passed`인지**, 변경 파일·점검 증거가 실제와 일치하는지 확인해야 한다. `failed`·`not_run`·`partial`·`blocked`이면 다음 단계를 보류한다. 이런 교차 필드 검사와 실행 제어는 데이터 선언만으로 강제되지 않는다.

`previous_results`로 앞 단계의 실제 결과를 전달한다. 마지막 연결 점검은 전체 `shared_goal.acceptance`까지 확인해야 완료된다. 연결 단계의 담당은 프런트 coder이며, 백엔드 문제가 발견되면 백엔드 담당에게 수정 단계를 다시 배정한다.

## run과 turn 선택

reader와 coder 모두 **`thread.run()`을 사용해도 순차 실행이 가능하다.** 설치된 `openai-codex 0.169.0`에서 `Thread.run()`은 내부적으로 `self.turn(...)`을 호출하고 그 handle의 `run()`으로 완료를 기다린다. `Thread`는 대화 상태이고, `Turn`은 그 안의 한 번의 실행이다. 같은 thread에서 `run()`을 여러 번 호출해도 문맥을 이어간다. [공식 시작 문서](https://github.com/openai/codex/blob/main/sdk/python/docs/getting-started.md), [공식 FAQ](https://github.com/openai/codex/blob/main/sdk/python/docs/faq.md)

`thread.turn()`은 시작된 실행의 `TurnHandle`을 먼저 받아 이벤트 스트리밍·중단·진행 중 개입을 제어할 때 적합하다. handle을 받았다는 이유만으로 그 단계가 완료된 것은 아니다. 순서 보장은 어느 메서드를 선택해도 하네스가 완료 결과와 점검 통과를 확인한 뒤 다음 작업을 시작하는 데서 나온다. [공식 API 문서](https://github.com/openai/codex/blob/main/sdk/python/docs/api-reference.md#turnhandle--asyncturnhandle)

이번 구성에는 요청별 reader thread와, 작업 영역별 coder thread를 권장한다. 샘플의 1·3번은 같은 프런트 thread를 사용하고 2번은 백엔드 thread를 사용한다. 영역 간 결과는 `previous_results`로 전달한다. 이 thread 재사용 방식은 SDK가 강제하는 규칙이 아니라 구현 제안이다.

## 샘플 범위와 후속 기획

샘플은 실제 로그의 문자 인증·주문 조회를 사용한다. 주문 카드 펼침에 필요한 배송 정보까지 목록 응답에 포함하므로 상세 조회 endpoint를 따로 만들지 않았다. 기존 `Order`와 조회 DTO의 필드 차이는 shared API에서 변환한다. SMS는 개발용 stub, 주문은 전화번호별 서버 fixture를 전제로 한다. 신규 주문 저장 연동·기존 localStorage 이전·실제 SMS 발송은 후속 범위로 명시했다. 주문 생성에서 조회까지 실사용 흐름을 완성하려면 이 범위를 별도 계획에 포함해야 한다.

후속 구현에서는 다음 세 가지를 우선 권장한다.

- 계약 검증: 배정 전에 JSON Schema와 예시를 검증하고 같은 예시를 프런트 mock·백엔드 응답 점검에 사용한다.
- 결과 기반 재배정: 실패한 단계의 결과와 증거를 해당 담당에게 다시 전달한다. 재시도 상한을 두고 미해결 시 후속 단계를 멈춘다.
- context 갱신 담당 단일화: coder가 낸 제안을 하네스가 확인해 `context.md`에 반영한다. 계획된 기능과 실제 완료된 기능을 구분한다.
