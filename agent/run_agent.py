from __future__ import annotations

import argparse
import json
import os
import re
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from openai_codex import ApprovalMode, Codex, Sandbox

# TASK_PATH = Path("./tasks")
# for path in TASK_PATH.glob("*.md"):
#     print(path.read_text())

# ---------- Reader input/output contracts ----------
class Task(BaseModel):
    task_id: str
    architecture: str
    context: str

class ReaderTask(Task):
    request: str
    architecture: str
    context: str
    task_document: str


class CoderTask(Task):
    objective: str
    target_dir: str
    references: dict[str, str]  # selected file contents only
    architecture: str
    acceptance: list[str]



class CodingJob(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: Literal["frontend", "backend"] = Field(
        description="개발 담당 영역. frontend 또는 backend 중 하나."
    )

    target_dir: str = Field(
        description="작업 대상 디렉토리. 예: frontend/src/pages/landing"
    )

    references: list[str] = Field(
        description="Coder가 참고할 기존 파일들의 상대 경로 목록."
    )

    objective: str = Field(
        description="Coder가 구현해야 하는 기능과 작업 목표."
    )

    acceptance: list[str] = Field(
        description="작업 완료 여부를 판단할 구체적인 요구사항 목록."
    )

class AgentOutput(BaseModel):
    model_config = ConfigDict(extra="forbid")   # Codex의 Structured Output이 strict=True로 처리되는 경우, JSON Schema의 모든 객체에 "additionalProperties": false가 있어야 함
    summary: str

class ReaderOutput(AgentOutput):
    jobs: list[CodingJob]
    context_update_proposal: str
    questions: list[str]

class CoderOutput(AgentOutput):
    status: Literal["completed", "partial", "blocked"]
    changed_files_claimed: list[str]
    tests_run: list[str]
    context_updated_claimed: bool
    warnings: list[str]


# ---------- common Codex SDK adapter ----------
class Agent:
    def __init__(
        self,
        *,
        task_schema: type[BaseModel],
        output_schema: type[BaseModel],
        config: dict,
    ):
        self.task_schema = task_schema
        self.output_schema = output_schema

        self.codex = Codex()
        self.thread = self.codex.thread_start(**config)


    def run(self, task: Task):
        result = self.thread.run(
            input=task.model_dump_json(indent=2),
            output_schema=self.output_schema.model_json_schema(),
        )

        return self.output_schema.model_validate_json(
            result.final_response
        )

    def close(self):
        self.codex.close()


READER_INSTRUCTIONS = """
너는 작업을 분배하는 에이전트야. 
`ARCHITECTURE.md`에는 현재작업 디렉토리 구조와 규칙이 있어.

너는 코더가 작업디렉토리를 전체를 매번 읽지 안고, 필요한 코드조각만 보고 코딩할수있게 읽을 파일을 선정해서 
이후에 코딩 에이전트가 너가 전달해준 파일들을 읽고 이를 참고해서 작업할거야.

그리고 코딩 에이전트가 실제로 제한된 환경에서만 작업할수 있게 너가 반환해준 디렉토리로
파이썬스크립트로 cd 명령어를 써서 옮긴뒤에 작업을 시킬거야. 


## 요구사항
agent가 프런트엔드나, 백엔드를 코딩할때 매번 전체 스크립트를 볼 필요없이, 부분을 정리해서 보며 격리된 환경에서 작업하길 바란다.
- 입력
  - 전체 스크립트가아니라, 디렉토리 구조와 현재 개발 context를 입력으로 준다.

- 출력 (output_schema 사용.)
    유저의 요청이 1개의 agent에게만 시켜도 될때가 있고, 백앤드개발 및 프런트개발이 동시에 진행돼야할때도 있는데 뭐뭐시킬지 리스트로 뽑아옴. 무조건 프런트엔드개발, 백앤드개발 종류로 나와야함. 너무 쓸데없이 린터, 검증 agent등을 키는건 목표가 아님.
    #### 예시1.
        예를들어 프런트에서 검색바를 추가할때 백앤드까진 필요없다면 `frontend/src/pages/landing`만 Agent 1개 뽑아서 실행시키면됨.
    #### 예시2.
        근데 만약 배송정보 조회 및 환불&취소 기능 추가시에는 `frontend/src/pages/orders`추가, `backend/order_api/`추가. 이런식으로 유동적으로 늘리기
  - Agent 옵션
  - (필수)작업할위치, context로 참고할 코드 
  - 작업내용 분리

- 기능
  + `context.md` 업데이트
    + 각 페이지별 기능 업데이트 (context용임으로, 상세항 코드 리뷰가 아니라, 짧은 해당 페이지 목표 요약설명)
    + 각 페이지의 json 입출력규칙 보관
  + 전체 디렉토리 소스코드가 아니라, 필요한 부분을 매번 지능적으로 능동적으로, 전체 소스코드에서 일부만 작업하게 한다.
  + 또한 코덱스 sdk를 새로운 `frontend/src/pages/{페이지명}`을 새로 알려준다. 
    + 새로운 기능및 독립페이지 개발시에는 새로운 디렉토리명
    + 기존 페이지 수정이 필요한 경우에는 기존 디렉토리명
  + "백앤드개발", "프런트개발"중 분류해서 어떤 작업을 주게할지도 구분한다.
    + "프런트개발"시에는 `frontend/` 디렉토리를 구조를 선정한다.
    + "백앤드개발"시에는 `backend/` 

"""

CODER_INSTRUCTIONS = """
ㅁㄴㅇㄴㅁ
"""


ROOT = Path(__file__).resolve().parents[1]

READER_SPEC = {
    "task_schema": ReaderTask,
    "output_schema": ReaderOutput,
    "config": {
        "model" : "gpt-5.6-luna",
        "cwd": str(ROOT),
        "sandbox": Sandbox.read_only,
        "approval_mode": ApprovalMode.deny_all,
        "developer_instructions": READER_INSTRUCTIONS,
        "config": {
            "model_reasoning_effort": "low",
        },
        "ephemeral": True,
    },
}

FRONTEND_SPEC = {
    "task_schema": CoderTask,
    "output_schema": CoderOutput,
    "config": {
        "model" : "gpt-5.6-luna",
        "cwd": str(ROOT),
        "sandbox": Sandbox.workspace_write,
        "approval_mode": ApprovalMode.deny_all,
        "developer_instructions": (
            "Domain: frontend.\n" + CODER_INSTRUCTIONS
        ),
        "config": {
            "model_reasoning_effort": "high",
        },
        "ephemeral": True,
    },
}

BACKEND_SPEC = {
    "task_schema": CoderTask,
    "output_schema": CoderOutput,
    "config": {
        "cwd": str(ROOT),
        "sandbox": Sandbox.workspace_write,
        "approval_mode": ApprovalMode.deny_all,
        "developer_instructions": (
            "Domain: backend.\n" + CODER_INSTRUCTIONS
        ),
        "config": {
            "model_reasoning_effort": "high",
        },
        "ephemeral": True,
    },
}

import datetime

def main():
    TASK_PATH = Path("./tasks")


    architecture = Path("../ARCHITECTURE.md").read_text(encoding="utf-8")
    context_path = Path("../context.md")
    context_path.touch(exist_ok=True)
    context = context_path.read_text(encoding="utf-8")
    reader = Agent(**READER_SPEC)

    try:
        for path in TASK_PATH.glob("*.md"):
            task_document = path.read_text(encoding="utf-8")

            reader_task = ReaderTask(
                request="다음 개발 요청을 분석하고 코딩 에이전트의 작업 환경 디렉토리와, 참고할 파일경로들, 그리고 context를 제공해",
                task_id=f"{path.stem}_{datetime.datetime.now():%Y%m%d_%H%M%S}",
                architecture=architecture,
                context=context,
                task_document=task_document,
            )

            result = reader.run(reader_task)

            print(f"\n===== {path.name} =====")
            print(result.model_dump_json(indent=2))

    finally:
        reader.close()


if __name__ == "__main__":
    main()


# frontend = Agent(**FRONTEND_SPEC)
# backend = Agent(**BACKEND_SPEC)
