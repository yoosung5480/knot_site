`codex exec`는 **Codex CLI를 비대화형(Non-interactive)으로 실행하는 명령어**야. 단순히 프롬프트를 전달하는 것뿐 아니라 모델, 추론 강도, 파일 접근 권한, 실행 로그, 세션 재사용까지 제어할 수 있어.

최신 공식 CLI 명령어 문서를 기준으로 정리했어.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://learn.chatgpt.com\&sz=32)

ChatGPT Learn+1



## **1. 기본 문법**

```
codex exec [OPTIONS] "PROMPT"
```

예를 들어:

```
codex exec \
  --sandbox workspace-write \
  --model gpt-6.1-sol \
  -c model_reasoning_effort=high \
  "현재 프로젝트의 아키텍처를 분석하고 문서화해."
```

`--model`에 지정하는 모델은 실제 계정에서 사용 가능한 모델이어야 해.

## **2. 주요 옵션 정리**

| 옵션                            | 의미                    | 사용 예시                            |
| ----------------------------- | --------------------- | -------------------------------- |
| `-m`, `--model`               | 사용할 모델 지정             | `-m <모델명>`                       |
| `-c`, `--config`              | 설정값 덮어쓰기              | `-c model_reasoning_effort=high` |
| `-s`, `--sandbox`             | 파일 및 명령 실행 권한         | `-s workspace-write`             |
| `-C`, `--cd`                  | 작업 디렉터리 지정            | `-C ./frontend`                  |
| `--approve-for-me`            | 자동 승인 검토 사용           | `--approve-for-me`               |
| `--json`                      | JSONL 이벤트 스트림 출력      | `--json`                         |
| `-o`, `--output-last-message` | 마지막 응답을 파일에 저장        | `-o result.md`                   |
| `--output-schema`             | 응답의 JSON Schema 지정    | `--output-schema schema.json`    |
| `--worktree`                  | 분리된 Git worktree에서 실행 | `--worktree`                     |
| `--ephemeral`                 | 세션 기록을 디스크에 보존하지 않음   | `--ephemeral`                    |
| `--skip-git-repo-check`       | Git 저장소 검사 생략         | `--skip-git-repo-check`          |
| `-p`, `--profile`             | 설정 프로필 적용             | `-p development`                 |
| `--image`, `-i`               | 이미지 파일 입력             | `-i design.png`                  |

[image](https://www.google.com/s2/favicons?domain=https://learn.chatgpt.com\&sz=32)

ChatGPT Learn

## **3. 권한 옵션:&#x20;**`--sandbox`

백그라운드 자동화에서는 특히 중요해.

| 값                    | 파일 읽기 | 파일 수정      | 사용 목적      |
| -------------------- | ----- | ---------- | ---------- |
| `read-only`          | 가능    | 불가         | 코드 분석, 리뷰  |
| `workspace-write`    | 가능    | 작업 공간 내 가능 | 일반적인 코드 개발 |
| `danger-full-access` | 광범위   | 광범위        | 격리된 개발 환경  |

단, `workspace-write`라고 해도 네가 프롬프트에서 정한 파일만 수정할 수 있도록 강제되는 건 아니야. 실제 접근 가능 범위를 제한하려면 샌드박스나 worktree 같은 실행 환경을 분리해야 해.

**이전 답변의&#x20;**`--ask-for-approval never`**&#x20;옵션은 최신 공식&#x20;**`codex exec`**&#x20;옵션 목록에 없으므로 제거하는 게 맞아.** 자동 승인 검토를 원하면 `--approve-for-me`를 사용하며, 이 옵션은 `--sandbox`와 함께 사용할 수 없어.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://learn.chatgpt.com\&sz=32)

ChatGPT Learn+1



## **4. 실행 방식과 결과 저장**

**A. Markdown 프롬프트 파일 실행**

```
codex exec -s workspace-write - < tasks/01.md
```

`-`는 표준 입력(stdin)에서 프롬프트를 읽으라는 의미야.

**B. 실행 로그와 최종 결과 분리**

```
codex exec -s workspace-write \
  --json \
  -o logs/result.md \
  - < tasks/01.md \
  > logs/events.jsonl \
  2> logs/errors.log
```

- `events.jsonl`: 진행 이벤트, 명령 실행, 파일 변경 등의 기록
- `result.md`: Codex 최종 응답
- `errors.log`: 표준 오류 출력

**C. 동일 세션 이어서 실행**

```
codex exec "프로젝트 분석"
codex exec resume --last "분석 내용을 기반으로 코드 수정"
```

`resume`을 사용하면 이전 Codex 대화 맥락까지 이어받아 작업할 수 있어. 반면 매번 새 `codex exec`를 실행하면 동일 파일은 공유해도 대화 세션은 별개야.

## **5. 네 자동화 파이프라인에 추천하는 옵션**

```

#!/bin/bash
set -euo pipefail

mkdir -p logs

for task in tasks/*.md; do
    name=$(basename "$task" .md)

    echo "RUNNING: $name"

    codex exec \
      --sandbox workspace-write \
      --json \
      --output-last-message "logs/$name.result.md" \
      - < "$task" \
      > "logs/$name.events.jsonl" \
      2> "logs/$name.stderr.log"

    echo "COMPLETED: $name"
done

```

이 구조는 각 작업을 **독립된 Codex 세션으로 실행하면서 파일 변경사항만 다음 단계로 전달**해. 네가 원하는 기능별 에이전트 분리와 잘 맞는 방식이야.

여기서 더 주목할 기능은 `--output-schema`야. 예를 들어 에이전트가 `{ "success": true, "modified_files": [...] }` 형태의 JSON을 반환하도록 정하면 Bash에서 결과를 검사해 다음 작업 진행 여부를 결정할 수 있어. 다만 모델의 성공 선언을 그대로 신뢰하기보다는 실제 빌드·테스트 결과와 함께 판단해야 해.

전체 옵션과 설치 버전에 따른 정확한 지원 여부는 직접 확인할 수 있어.

```
codex --version
codex exec --help
codex exec resume --help
```

공식 문서: [Codex CLI 명령어 레퍼런스](https://learn.chatgpt.com/docs/developer-commands?utm_source=chatgpt.com)

**핵심은&#x20;**`exec`**가 작업 실행 도구이지 워크플로 오케스트레이터는 아니라는 점이야.** 실행 순서, 실패 판정, 재시도, 파일 접근 범위 검증은 Bash에서 별도로 제어하는 게 가장 확실해.