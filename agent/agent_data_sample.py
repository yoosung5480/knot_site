"""하네스 입출력 데이터 선언과 Reader 출력 샘플 하나. Pydantic v2 기준."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class DataModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Task(DataModel):
    task_id: str = Field(description="사용자 요청 전체를 식별하는 ID. 모든 단계에서 유지한다.")
    architecture: str = Field(description="ARCHITECTURE.md의 내용.")
    context: str = Field(description="현재 context.md의 내용.")


class ReaderTask(Task):
    request: str = Field(description="사용자가 요청한 이번 작업의 내용.")
    task_document: str = Field(description="요청에 대응하는 tasks/*.md의 내용.")
    directory_tree: str = Field(description="코드 전문 대신 제공할 현재 디렉토리 구조.")


class JsonContract(DataModel):
    json_schema: str = Field(
        description="JSON Schema 문서의 JSON 문자열. 필드명·타입·필수 여부·중첩 구조를 확정한다."
    )
    example_json: str = Field(description="위 스키마를 만족하는 JSON 예시 문자열.")


class ApiEndpoint(DataModel):
    method: Literal["GET", "POST", "PUT", "PATCH", "DELETE"] = Field(
        description="HTTP 메서드."
    )
    path: str = Field(description="API 경로. 경로 변수는 {orderId}처럼 표기한다.")
    auth: Literal["none", "bearer"] = Field(
        description="bearer이면 Authorization: Bearer {sessionToken} 헤더가 필요하다."
    )
    request: JsonContract = Field(
        description="path·query·body를 키로 갖는 요청 데이터 계약. 헤더 인증은 auth로 표현한다."
    )
    success_status: int = Field(description="성공 응답의 HTTP 상태 코드.")
    response: JsonContract = Field(description="성공 응답 body의 JSON 계약.")
    error_statuses: list[int] = Field(description="공통 오류 body를 반환하는 HTTP 상태 코드 목록.")


class ApiContract(DataModel):
    contract_id: str = Field(description="여러 작업이 같은 API 계약을 참조하는 ID.")
    version: int = Field(ge=1, description="계약 버전. 필드나 의미를 변경하면 새 버전을 만든다.")
    rules: list[str] = Field(description="인증·날짜·상태값 등 양쪽 구현에 공통으로 적용할 의미 규칙.")
    error: JsonContract = Field(description="이 계약의 모든 endpoint가 공유하는 오류 body 계약.")
    endpoints: list[ApiEndpoint] = Field(description="구현 전에 확정할 API별 요청·응답 계약.")


class SharedGoal(DataModel):
    objective: str = Field(description="프런트엔드·백엔드가 함께 달성할 이번 요청 전체의 목표.")
    acceptance: list[str] = Field(description="개별 단계 성공과 별개로 전체 요청이 충족해야 할 완료 기준.")
    constraints: list[str] = Field(description="모든 작업에서 보존할 기존 동작·아키텍처·작업 범위.")
    api_contracts: list[ApiContract] = Field(
        description="코딩 전에 공유하는 확정 API 계약. API 변경이 없는 요청이면 빈 목록."
    )


class CodingJob(DataModel):
    index: int = Field(
        ge=1, description="1부터 시작하는 연속 실행 번호. 앞 단계의 구현·점검 성공 후 실행한다."
    )
    kind: Literal["frontend", "backend"] = Field(description="작업을 담당할 코딩 에이전트 영역.")
    phase: Literal["implementation", "integration"] = Field(
        description="구현·자체 점검 또는 양쪽 연결·점검. 별도 점검 에이전트 종류를 만들지 않는다."
    )
    target_dir: str = Field(description="작업의 중심 디렉토리. 저장소 루트 기준 상대 경로.")
    allowed_write_paths: list[str] = Field(
        description="이 단계에서 수정 가능한 파일·디렉토리의 상대 경로. target_dir도 포함한다."
    )
    references: list[str] = Field(description="선별해서 읽을 기존 파일의 상대 경로. 코드 전문은 담지 않는다.")
    api_contract_ids: list[str] = Field(description="shared_goal.api_contracts에서 사용할 계약 ID 목록.")
    objective: str = Field(description="공통 목표 중 이 단계가 맡을 구현·점검 내용.")
    acceptance: list[str] = Field(description="다음 단계로 넘어가기 전에 이 단계가 입증할 완료 기준.")


class ReaderOutput(DataModel):
    task_id: str = Field(description="입력 ReaderTask와 동일한 요청 ID.")
    summary: str = Field(description="분석 결과와 작업을 이 순서로 나눈 이유.")
    shared_goal: SharedGoal = Field(description="모든 coder에게 동일하게 전달할 전체 목표와 API 계약.")
    jobs: list[CodingJob] = Field(description="요청에 맞춰 index 오름차순으로 배치한 순차 작업 목록.")
    context_update_proposal: str = Field(description="완료 후 context.md에 반영할 기능·JSON 계약 요약 초안.")
    assumptions: list[str] = Field(description="추가 질문 없이 이번 계획에 적용한 가정과 범위 결정.")
    questions: list[str] = Field(description="미해결이면 코딩 착수를 보류할 질문. 없으면 빈 목록.")


class ReferenceContent(DataModel):
    path: str = Field(description="참조 파일의 저장소 루트 기준 상대 경로.")
    content: str = Field(description="하네스가 선별해서 제공하는 해당 파일의 코드 또는 문서 내용.")


class CheckResult(DataModel):
    criterion: str = Field(description="점검한 작업 완료 기준.")
    status: Literal["passed", "failed", "not_run"] = Field(description="해당 기준의 실제 점검 결과.")
    evidence: str = Field(description="실행 명령과 관찰 결과 또는 미실행 사유. 주장과 증거를 구분한다.")


class CoderOutput(DataModel):
    task_id: str = Field(description="이번 결과가 속한 전체 요청 ID.")
    job_index: int = Field(ge=1, description="수행한 CodingJob.index.")
    summary: str = Field(description="이 단계의 구현·점검 결과 요약.")
    status: Literal["completed", "partial", "blocked"] = Field(description="해당 단계의 완료 상태.")
    changed_files_claimed: list[str] = Field(description="coder가 수정했다고 보고한 상대 경로. 하네스가 확인한다.")
    checks: list[CheckResult] = Field(description="배정된 모든 완료 기준에 대한 점검 결과와 근거.")
    handoff: str = Field(description="다음 단계에 전달할 구현 내용·주의점·관찰 결과.")
    context_update_proposal: str = Field(description="실제 구현 결과를 반영한 context.md 갱신 제안.")
    blockers: list[str] = Field(description="진행이나 완료를 막는 문제. 없으면 빈 목록.")


class CoderTask(Task):
    shared_goal: SharedGoal = Field(description="ReaderOutput에서 선택한 계약 버전까지 그대로 전달하는 공통 목표.")
    job: CodingJob = Field(description="이번 호출에서 수행할 단일 단계.")
    references: list[ReferenceContent] = Field(description="이번 단계에 필요한 참조 파일의 선별된 내용.")
    previous_results: list[CoderOutput] = Field(
        description="앞선 단계들의 완료·점검 결과. 첫 단계는 빈 목록이며, 같은 thread여도 명시적으로 전달한다."
    )


# 하나의 하드코딩 샘플: SMS 인증 → 주문 목록·배송 상세 조회 요청의 Reader 출력.
SAMPLE_READER_OUTPUT = ReaderOutput(
    task_id="주문정보_조회_시스템_20261116_sample",
    summary="공통 JSON을 먼저 확정하고 프런트 구현·점검 → 백엔드 구현·점검 → 연결 점검 순으로 진행한다.",
    shared_goal=SharedGoal(
        objective="전화번호 문자 인증 후 자신의 주문 목록과 카드형 배송 상세를 조회한다.",
        acceptance=[
            "문자 인증 전에는 주문을 노출하지 않고 인증 후에는 본인의 주문만 조회한다.",
            "작품 사진·이름, 주문일·상태, 주소와 배송 단계·갱신 시각·배송조회 버튼을 표시한다.",
            "실제 백엔드 연결까지 점검하며 기존 주문 생성·주문 결과 화면을 유지한다.",
        ],
        constraints=[
            "ARCHITECTURE.md와 Page Module R-01~R-11을 보존한다.",
            "기존 Order 타입과 신규 조회 DTO의 변환은 shared API에서 처리한다.",
            "합의한 API 계약을 coder가 단독 변경하지 않는다.",
            "예시는 조회 기능에 한정하며 신규 주문 저장 연동·과거 localStorage 이전은 포함하지 않는다.",
        ],
        api_contracts=[
            ApiContract(
                contract_id="order-lookup",
                version=1,
                rules=[
                    "전화번호는 하이픈 없는 국내 번호, 시각은 UTC ISO 8601 문자열로 통일한다.",
                    "requestId는 인증 요청 ID이며 code는 숫자 6자리 문자열이다.",
                    "OTP는 5분 만료·1회 사용·최대 5회 검증 시도·60초 재발송 간격을 적용한다.",
                    "sessionToken은 인증된 전화번호에 연결된 30분 만료 bearer 토큰이다.",
                    "빈 주문 목록은 200과 orders: []로 반환한다.",
                    "오류 코드는 INVALID_REQUEST=400, AUTH_REQUIRED·OTP_INVALID·OTP_EXPIRED=401, RATE_LIMITED=429, INTERNAL_ERROR=500이다.",
                    "shipping.stage는 preparing·in_transit·delivered이며 화면에서는 한국어로 표시한다.",
                    "trackingUrl이 null이면 배송조회 버튼을 비활성화한다.",
                    "이 샘플의 서버 주문 fixture는 인증된 전화번호와 연결하며 실사용 주문 저장은 후속 범위다.",
                ],
                error=JsonContract(
                    json_schema='''{
                      "type": "object", "additionalProperties": false,
                      "required": ["error"], "properties": {"error": {
                        "type": "object", "additionalProperties": false,
                        "required": ["code", "message"], "properties": {
                          "code": {"type": "string", "enum": ["INVALID_REQUEST", "AUTH_REQUIRED", "OTP_INVALID", "OTP_EXPIRED", "RATE_LIMITED", "INTERNAL_ERROR"]},
                          "message": {"type": "string"}
                        }
                      }}
                    }''',
                    example_json='{"error":{"code":"AUTH_REQUIRED","message":"문자 인증이 필요합니다."}}',
                ),
                endpoints=[
                    ApiEndpoint(
                        method="POST",
                        path="/api/auth/sms/request",
                        auth="none",
                        request=JsonContract(
                            json_schema='''{
                              "type": "object", "additionalProperties": false,
                              "required": ["body"], "properties": {"body": {
                                "type": "object", "additionalProperties": false,
                                "required": ["phone"], "properties": {"phone": {"type": "string", "pattern": "^01[0-9]{8,9}$"}}
                              }}
                            }''',
                            example_json='{"body":{"phone":"01012345678"}}',
                        ),
                        success_status=200,
                        response=JsonContract(
                            json_schema='''{
                              "type": "object", "additionalProperties": false,
                              "required": ["requestId", "expiresAt", "resendAfterSeconds"],
                              "properties": {
                                "requestId": {"type": "string"},
                                "expiresAt": {"type": "string", "format": "date-time"},
                                "resendAfterSeconds": {"type": "integer", "minimum": 0}
                              }
                            }''',
                            example_json='{"requestId":"sms-example","expiresAt":"2026-11-16T01:05:00Z","resendAfterSeconds":60}',
                        ),
                        error_statuses=[400, 429, 500],
                    ),
                    ApiEndpoint(
                        method="POST",
                        path="/api/auth/sms/verify",
                        auth="none",
                        request=JsonContract(
                            json_schema='''{
                              "type": "object", "additionalProperties": false,
                              "required": ["body"], "properties": {"body": {
                                "type": "object", "additionalProperties": false,
                                "required": ["requestId", "phone", "code"], "properties": {
                                  "requestId": {"type": "string"},
                                  "phone": {"type": "string", "pattern": "^01[0-9]{8,9}$"},
                                  "code": {"type": "string", "pattern": "^[0-9]{6}$"}
                                }
                              }}
                            }''',
                            example_json='{"body":{"requestId":"sms-example","phone":"01012345678","code":"012345"}}',
                        ),
                        success_status=200,
                        response=JsonContract(
                            json_schema='''{
                              "type": "object", "additionalProperties": false,
                              "required": ["sessionToken", "verifiedPhone", "expiresAt"],
                              "properties": {
                                "sessionToken": {"type": "string"},
                                "verifiedPhone": {"type": "string", "pattern": "^01[0-9]{8,9}$"},
                                "expiresAt": {"type": "string", "format": "date-time"}
                              }
                            }''',
                            example_json='{"sessionToken":"example-token","verifiedPhone":"01012345678","expiresAt":"2026-11-16T01:30:00Z"}',
                        ),
                        error_statuses=[400, 401, 429, 500],
                    ),
                    ApiEndpoint(
                        method="GET",
                        path="/api/orders",
                        auth="bearer",
                        request=JsonContract(
                            json_schema='{"type":"object","properties":{},"additionalProperties":false}',
                            example_json='{}',
                        ),
                        success_status=200,
                        response=JsonContract(
                            json_schema='''{
                              "type": "object", "additionalProperties": false,
                              "required": ["orders"], "properties": {"orders": {
                                "type": "array", "items": {
                                  "type": "object", "additionalProperties": false,
                                  "required": ["id", "items", "orderedAt", "status", "address", "shipping"],
                                  "properties": {
                                    "id": {"type": "string"},
                                    "items": {"type": "array", "items": {
                                      "type": "object", "additionalProperties": false,
                                      "required": ["name", "image", "quantity"], "properties": {
                                        "name": {"type": "string"}, "image": {"type": "string"},
                                        "quantity": {"type": "integer", "minimum": 1}
                                      }
                                    }},
                                    "orderedAt": {"type": "string", "format": "date-time"},
                                    "status": {"type": "string", "enum": ["pending", "paid", "failed", "cancelled"]},
                                    "address": {"type": "string"},
                                    "shipping": {
                                      "type": "object", "additionalProperties": false,
                                      "required": ["stage", "updatedAt", "trackingUrl"], "properties": {
                                        "stage": {"type": "string", "enum": ["preparing", "in_transit", "delivered"]},
                                        "updatedAt": {"type": "string", "format": "date-time"},
                                        "trackingUrl": {"type": ["string", "null"], "format": "uri"}
                                      }
                                    }
                                  }
                                }
                              }}
                            }''',
                            example_json='''{"orders":[{
                              "id":"order-example", "items":[{"name":"매듭 작품","image":"/images/knot-1.svg","quantity":1}],
                              "orderedAt":"2026-11-15T03:00:00Z", "status":"paid", "address":"테스트용 예시 주소",
                              "shipping":{"stage":"preparing","updatedAt":"2026-11-16T01:00:00Z","trackingUrl":null}
                            }]}''',
                        ),
                        error_statuses=[401, 500],
                    ),
                ],
            ),
        ],
    ),
    jobs=[
        CodingJob(
            index=1,
            kind="frontend",
            phase="implementation",
            target_dir="frontend/src/pages/orders",
            allowed_write_paths=[
                "frontend/src/pages/orders", "frontend/src/app/App.tsx", "frontend/src/shared/api",
            ],
            references=[
                "ARCHITECTURE.md", "frontend/src/AGENTS.md", "frontend/src/app/App.tsx",
                "frontend/src/shared/domain/types.ts", "frontend/src/shared/api/shopApi.ts",
                "frontend/src/pages/order-result/index.ts",
            ],
            api_contract_ids=["order-lookup"],
            objective="공통 계약 fixture로 문자 인증 UI·/orders 목록·카드 펼침 배송 상세를 구현하고 점검한다.",
            acceptance=[
                "계약 예시와 동일한 mock adapter를 사용하고 API 호출은 Hook/shared API에 둔다.",
                "인증 전 숨김, OTP 오류·재발송, 빈 목록·로딩·오류 상태를 점검한다.",
                "배송 3단계·갱신 시각·배송조회 버튼과 기존 /orders/:id 라우트 보존을 점검한다.",
            ],
        ),
        CodingJob(
            index=2,
            kind="backend",
            phase="implementation",
            target_dir="backend/src",
            allowed_write_paths=["backend/src", "backend/tests"],
            references=["ARCHITECTURE.md", "backend/src/app.py", "agent/tasks/주문정보_조회_시스템.md"],
            api_contract_ids=["order-lookup"],
            objective="동일 계약으로 OTP·인증 토큰·주문 조회 API를 구현하고 서버 fixture로 자체 점검한다.",
            acceptance=[
                "요청·성공 응답·오류 body와 상태 코드를 공유 계약에 맞춰 점검한다.",
                "OTP 만료·재사용·시도 횟수·재발송 간격과 타인 주문 접근 차단을 점검한다.",
                "인증 전화번호별 주문 fixture를 제공하고 시작 명령·접속 주소를 handoff에 남긴다.",
            ],
        ),
        CodingJob(
            index=3,
            kind="frontend",
            phase="integration",
            target_dir="frontend/src/shared/api",
            allowed_write_paths=["frontend/src/shared/api", "frontend/src/pages/orders", "frontend/vite.config.ts"],
            references=["frontend/src/shared/api/shopApi.ts", "frontend/vite.config.ts", "backend/src/app.py"],
            api_contract_ids=["order-lookup"],
            objective="기존 프런트 담당 thread에서 API adapter를 실제 백엔드에 연결하고 전체 흐름을 점검한다.",
            acceptance=[
                "앞선 두 단계의 결과를 받아 mock을 실제 HTTP adapter로 교체한다.",
                "실제 서버로 문자 인증 → 주문 목록 → 배송 카드 펼치기 흐름을 점검한다.",
                "빈 주문·인증 실패·만료 토큰·서버 오류와 기존 주문 생성·결과 화면 회귀를 점검한다.",
                "발견한 백엔드 문제는 계약을 바꾸거나 소유 범위 밖을 수정하지 않고 blocker로 보고한다.",
            ],
        ),
    ],
    context_update_proposal="orders 페이지 목표, order-lookup v1의 JSON 계약, 실제 연결 점검 결과와 조회용 fixture 범위를 기록한다.",
    assumptions=[
        "SMS는 개발용 stub을 사용하며 실제 SMS 사업자 연결은 후속 작업으로 둔다.",
        "조회용 주문은 서버 fixture로 제공한다. 신규 주문 저장 연동과 과거 주문 이전은 별도 계획이 필요하다.",
        "배송 상세는 목록 응답에 포함하여 별도 상세 조회 endpoint를 추가하지 않는다.",
    ],
    questions=[],
)
