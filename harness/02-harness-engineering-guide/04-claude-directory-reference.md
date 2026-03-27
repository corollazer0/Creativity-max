# .claude 디렉토리 레퍼런스 (2026년 3월 기준)

> 프로젝트 하위 `.claude/` 폴더에 지정하여 사용할 수 있는 모든 하네스 구성 요소
> 버전: 1.0.0

---

## 전체 디렉토리 구조

```
프로젝트 루트/
├── .mcp.json                              # MCP 서버 설정 (프로젝트 스코프)
├── CLAUDE.md                              # 프로젝트 지시사항 (루트 위치도 가능)
│
└── .claude/
    ├── CLAUDE.md                          # 프로젝트 지시사항 (메모리)
    ├── settings.json                      # 프로젝트 설정 (공유용, git commit 가능)
    ├── settings.local.json                # 로컬 전용 설정 (gitignore)
    │
    ├── skills/                            # 스킬 (= 구 commands의 상위 호환)
    │   └── <skill-name>/
    │       ├── SKILL.md                   # 스킬 정의 (필수)
    │       ├── scripts/                   # 실행 스크립트
    │       ├── references/                # 참조 문서
    │       └── assets/                    # 템플릿, 아이콘 등
    │
    ├── commands/                          # 슬래시 커맨드 (레거시, 여전히 동작)
    │   └── <command-name>.md              # 커맨드 정의
    │
    ├── agents/                            # 서브에이전트 정의
    │   └── <agent-name>.md                # 에이전트 정의
    │
    ├── rules/                             # 규칙 파일 (조건부 로딩 가능)
    │   ├── code-style.md                  # 코드 스타일 규칙
    │   ├── testing.md                     # 테스트 규칙
    │   └── frontend/                      # 하위 디렉토리 가능
    │       └── react-conventions.md
    │
    ├── agent-memory/                      # 에이전트 영속 메모리 (project scope)
    │   └── <agent-name>/
    │       ├── MEMORY.md
    │       └── *.md
    │
    └── agent-memory-local/                # 에이전트 영속 메모리 (local scope, gitignore)
        └── <agent-name>/
            ├── MEMORY.md
            └── *.md
```

---

## 1. CLAUDE.md — 프로젝트 지시사항

| 항목 | 설명 |
|------|------|
| **위치** | `.claude/CLAUDE.md` 또는 프로젝트 루트 `CLAUDE.md` |
| **역할** | 매 세션 시작 시 로드되는 영구 지시사항 |
| **용도** | 빌드 명령, 코딩 표준, 아키텍처 결정, 워크플로우 |
| **권장 길이** | 200줄 이내 |
| **추가 파일 로드** | `@path/to/file` 문법으로 import 가능 (최대 5단계) |
| **생성 방법** | `/init` 명령으로 자동 생성 가능 |

```markdown
# 프로젝트 규칙
- 커밋 메시지는 한글로 작성
- 테스트는 항상 `npm test`로 실행
- API 핸들러는 src/api/handlers/에 위치

@docs/architecture.md
```

---

## 2. Skills — 스킬 (구 Commands의 상위 호환)

| 항목 | 설명 |
|------|------|
| **위치** | `.claude/skills/<skill-name>/SKILL.md` |
| **역할** | 재사용 가능한 작업/지식 정의 → 슬래시 커맨드(`/skill-name`)로 호출 |
| **자동 호출** | Claude가 description을 보고 관련 시 자동 로드 가능 |
| **수동 전용** | `disable-model-invocation: true`로 자동 호출 방지 |

### SKILL.md Frontmatter 필드

| 필드 | 필수 | 설명 |
|------|------|------|
| `name` | 아니오 | 슬래시 커맨드 이름 (소문자, 하이픈) |
| `description` | 권장 | 스킬 설명 — Claude가 자동 호출 판단에 사용 |
| `argument-hint` | 아니오 | 자동완성 시 인자 힌트 (예: `[issue-number]`) |
| `disable-model-invocation` | 아니오 | `true`: 사용자만 호출 가능 (자동 호출 차단) |
| `user-invocable` | 아니오 | `false`: `/` 메뉴에서 숨김 (Claude만 호출) |
| `allowed-tools` | 아니오 | 스킬 활성 시 사용 가능한 도구 제한 |
| `model` | 아니오 | 스킬 실행 시 사용할 모델 |
| `effort` | 아니오 | 노력 수준: `low`, `medium`, `high`, `max` |
| `context` | 아니오 | `fork`: 격리된 서브에이전트에서 실행 |
| `agent` | 아니오 | `context: fork` 시 사용할 에이전트 타입 |
| `hooks` | 아니오 | 스킬 라이프사이클에 스코프된 훅 |
| `paths` | 아니오 | glob 패턴 — 매칭 파일 작업 시에만 활성화 |
| `shell` | 아니오 | `bash` (기본) 또는 `powershell` |

### 변수 치환

| 변수 | 설명 |
|------|------|
| `$ARGUMENTS` | 호출 시 전달된 모든 인자 |
| `$ARGUMENTS[N]` / `$N` | N번째 인자 (0-based) |
| `${CLAUDE_SESSION_ID}` | 현재 세션 ID |
| `${CLAUDE_SKILL_DIR}` | SKILL.md가 있는 디렉토리 경로 |

### 동적 컨텍스트 주입

`` !`command` `` 문법으로 셸 명령 실행 결과를 스킬에 주입:

```yaml
---
name: pr-summary
context: fork
---
PR diff: !`gh pr diff`
Changed files: !`gh pr diff --name-only`
```

---

## 3. Commands — 슬래시 커맨드 (레거시)

| 항목 | 설명 |
|------|------|
| **위치** | `.claude/commands/<command-name>.md` |
| **역할** | Skills와 동일하게 동작 (슬래시 커맨드 생성) |
| **상태** | **Skills에 통합됨** — 기존 파일은 계속 동작하지만 Skills 권장 |
| **우선순위** | 같은 이름의 Skill과 Command가 있으면 Skill이 우선 |

```markdown
<!-- .claude/commands/deploy.md -->
프로덕션에 배포합니다:
1. 테스트 실행
2. 빌드
3. 배포
```

---

## 4. Agents — 서브에이전트

| 항목 | 설명 |
|------|------|
| **위치** | `.claude/agents/<agent-name>.md` |
| **역할** | 특화된 AI 에이전트 정의 — 독립 컨텍스트, 도구 제한, 모델 선택 |
| **관리** | `/agents` 명령으로 생성/편집/삭제 가능 |
| **호출** | Claude 자동 위임, `@에이전트명`, `claude --agent <name>` |

### 에이전트 Frontmatter 필드

| 필드 | 필수 | 설명 |
|------|------|------|
| `name` | 예 | 고유 식별자 (소문자, 하이픈) |
| `description` | 예 | Claude가 위임 판단에 사용하는 설명 |
| `tools` | 아니오 | 사용 가능 도구 (허용 목록) |
| `disallowedTools` | 아니오 | 사용 불가 도구 (차단 목록) |
| `model` | 아니오 | `sonnet`, `opus`, `haiku`, 또는 전체 모델 ID |
| `permissionMode` | 아니오 | `default`, `acceptEdits`, `dontAsk`, `bypassPermissions`, `plan` |
| `maxTurns` | 아니오 | 최대 에이전트 턴 수 |
| `skills` | 아니오 | 시작 시 주입할 스킬 목록 |
| `mcpServers` | 아니오 | 에이전트 전용 MCP 서버 |
| `hooks` | 아니오 | 에이전트 라이프사이클 훅 |
| `memory` | 아니오 | 영속 메모리: `user`, `project`, `local` |
| `background` | 아니오 | `true`: 항상 백그라운드 실행 |
| `effort` | 아니오 | 노력 수준 |
| `isolation` | 아니오 | `worktree`: 격리된 git worktree에서 실행 |
| `initialPrompt` | 아니오 | `--agent`로 실행 시 자동 제출되는 첫 프롬프트 |

### 빌트인 에이전트

| 에이전트 | 모델 | 용도 |
|----------|------|------|
| **Explore** | Haiku | 읽기 전용 코드베이스 탐색 |
| **Plan** | 상속 | 계획 모드에서 리서치 |
| **general-purpose** | 상속 | 복잡한 멀티스텝 작업 |
| **Bash** | 상속 | 터미널 명령 실행 |
| **Claude Code Guide** | Haiku | Claude Code 기능 질문 답변 |

---

## 5. Rules — 규칙 파일

| 항목 | 설명 |
|------|------|
| **위치** | `.claude/rules/*.md` (재귀 탐색) |
| **역할** | CLAUDE.md를 주제별로 분리 — 모듈화된 지시사항 |
| **조건부 로딩** | `paths` frontmatter로 특정 파일 작업 시에만 로드 |
| **로드 시점** | `paths` 없으면 세션 시작 시, 있으면 매칭 파일 작업 시 |

```markdown
<!-- .claude/rules/react-components.md -->
---
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
---

# React 컴포넌트 규칙
- 컴포넌트는 200줄 이내로 유지
- boolean prop 남용 금지
- compound component 패턴 사용 권장
```

---

## 6. Settings — 설정

| 항목 | 설명 |
|------|------|
| **위치 (공유)** | `.claude/settings.json` — git commit 가능 |
| **위치 (로컬)** | `.claude/settings.local.json` — gitignore |
| **역할** | 권한, 환경변수, 훅, 모델, 에이전트 기본값 등 설정 |

### 주요 설정 항목

```json
{
  "permissions": {
    "allow": ["Bash(npm *)", "Read"],
    "deny": ["Agent(Explore)"]
  },
  "hooks": {
    "PreToolUse": [...],
    "PostToolUse": [...],
    "SessionStart": [...],
    "Stop": [...]
  },
  "agent": "my-default-agent",
  "autoMemoryEnabled": true,
  "claudeMdExcludes": ["**/other-team/CLAUDE.md"]
}
```

---

## 7. Hooks — 이벤트 훅

settings.json에서 정의하며, 24개의 훅 이벤트를 지원합니다.

### 훅 이벤트 목록

| 카테고리 | 이벤트 | 설명 |
|----------|--------|------|
| **세션** | `SessionStart` | 세션 시작/재개 |
| | `SessionEnd` | 세션 종료 |
| | `InstructionsLoaded` | CLAUDE.md/rules 로드 시 |
| **사용자** | `UserPromptSubmit` | 프롬프트 처리 전 |
| | `Notification` | 알림 발생 시 |
| **도구** | `PreToolUse` | 도구 실행 전 (차단 가능) |
| | `PostToolUse` | 도구 성공 후 |
| | `PostToolUseFailure` | 도구 실패 후 |
| | `PermissionRequest` | 권한 대화상자 시 |
| **에이전트** | `SubagentStart` | 서브에이전트 시작 |
| | `SubagentStop` | 서브에이전트 종료 |
| | `TeammateIdle` | 팀원 에이전트 대기 |
| | `TaskCreated` | 태스크 생성 |
| | `TaskCompleted` | 태스크 완료 |
| **흐름** | `Stop` | Claude 응답 완료 |
| | `StopFailure` | API 에러로 턴 종료 |
| **환경** | `ConfigChange` | 설정 파일 변경 |
| | `CwdChanged` | 작업 디렉토리 변경 |
| | `FileChanged` | 감시 파일 변경 |
| | `WorktreeCreate/Remove` | Worktree 생성/제거 |
| **컨텍스트** | `PreCompact` / `PostCompact` | 컨텍스트 압축 전/후 |
| **MCP** | `Elicitation` / `ElicitationResult` | MCP 서버 사용자 입력 |

### 훅 핸들러 유형

| 유형 | 설명 |
|------|------|
| `command` | 셸 스크립트 실행 (stdin으로 JSON 수신) |
| `http` | HTTP POST 요청 전송 |
| `prompt` | Claude 모델에 단일 턴 평가 요청 |
| `agent` | 서브에이전트 생성하여 도구 사용 가능한 평가 |

---

## 8. MCP — Model Context Protocol

| 항목 | 설명 |
|------|------|
| **정의** | AI와 외부 도구/데이터를 연결하는 개방형 표준 프로토콜 |
| **역할** | Claude Code에 외부 도구, DB, API 접근 능력 부여 |
| **설정 위치** | `.mcp.json` (프로젝트 루트, git commit 가능) 또는 `~/.claude.json` (로컬/유저) |
| **관리 명령** | `claude mcp add/list/get/remove`, 세션 내 `/mcp` |

### MCP로 할 수 있는 것

- 이슈 트래커에서 기능 구현 (Jira, Linear)
- 모니터링 데이터 분석 (Sentry, Datadog)
- 데이터베이스 직접 쿼리 (PostgreSQL, MySQL)
- 디자인 통합 (Figma)
- GitHub PR 리뷰, 이슈 관리
- 브라우저 자동화 테스트 (Playwright)

### 전송 방식 3가지

| 방식 | 용도 | 예시 |
|------|------|------|
| **HTTP** (권장) | 클라우드 서비스 연결 | `claude mcp add --transport http notion https://mcp.notion.com/mcp` |
| **SSE** (레거시) | 서버 이벤트 스트리밍 | `claude mcp add --transport sse asana https://mcp.asana.com/sse` |
| **stdio** | 로컬 프로세스 실행 | `claude mcp add --transport stdio db -- npx -y @bytebase/dbhub --dsn "..."` |

### 설치 스코프

| 스코프 | 저장 위치 | 용도 |
|--------|----------|------|
| **local** (기본) | `~/.claude.json` | 개인 전용, 현재 프로젝트만 |
| **project** | `.mcp.json` (프로젝트 루트) | 팀 공유, git commit |
| **user** | `~/.claude.json` | 개인 전용, 모든 프로젝트 |

### .mcp.json 예시

```json
{
  "mcpServers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/"
    },
    "db": {
      "command": "npx",
      "args": ["-y", "@bytebase/dbhub", "--dsn", "${DATABASE_URL}"],
      "env": {}
    }
  }
}
```

> 환경변수 치환 지원: `${VAR}`, `${VAR:-default}`

### 에이전트에서 MCP 사용

에이전트 frontmatter에서 MCP 서버를 스코프하여 사용 가능:

```yaml
---
name: db-analyst
description: 데이터베이스 분석 전문가
mcpServers:
  - db-tools:
      type: stdio
      command: npx
      args: ["-y", "@bytebase/dbhub"]
  - github  # 이미 설정된 서버 참조
---
```

### MCP vs 다른 하네스 구성 요소

| 비교 | MCP | Skills | Hooks |
|------|-----|--------|-------|
| **역할** | 외부 도구 연결 | 작업 절차 정의 | 이벤트 반응 자동화 |
| **예시** | DB 쿼리, GitHub API | `/ux-audit` 실행 | 커밋 전 린트 |
| **위치** | `.mcp.json` | `.claude/skills/` | `settings.json` |

---

## 9. Agent Memory — 에이전트 영속 메모리

| 항목 | 설명 |
|------|------|
| **위치 (project)** | `.claude/agent-memory/<agent-name>/` |
| **위치 (local)** | `.claude/agent-memory-local/<agent-name>/` |
| **역할** | 에이전트가 세션 간 학습한 내용을 저장 |
| **활성화** | 에이전트 frontmatter에 `memory: project` 또는 `memory: local` 설정 |

---

## 10. Auto Memory — 자동 메모리 (모델 자체 관리)

| 항목 | 설명 |
|------|------|
| **위치** | `~/.claude/projects/<project>/memory/` (프로젝트 `.claude/` 하위가 **아님**) |
| **역할** | Claude가 세션 중 스스로 학습한 내용을 자동 저장 |
| **작성 주체** | **Claude 자체** (사용자가 아닌 모델이 작성) |
| **로드** | 매 세션 시작 시 MEMORY.md의 처음 200줄 또는 25KB 자동 로드 |
| **관리** | `/memory` 명령으로 확인/편집, 또는 파일 직접 수정 |
| **설정** | `autoMemoryEnabled: true/false` (settings.json) |

### 왜 `.claude/` 하위가 아닌가?

Auto Memory는 **프로젝트 디렉토리가 아닌 사용자 홈 디렉토리** (`~/.claude/projects/`)에 저장됩니다:

```
~/.claude/projects/<project-path>/memory/    ← Auto Memory (모델이 자동 관리)
.claude/agent-memory/<agent-name>/           ← Agent Memory (에이전트 전용)
```

| 구분 | Auto Memory | Agent Memory |
|------|-------------|--------------|
| **저장 위치** | `~/.claude/projects/` (홈) | `.claude/agent-memory/` (프로젝트) |
| **작성 주체** | 주 에이전트(Claude) 자동 | 서브에이전트 |
| **git 추적** | 불가 (홈 디렉토리) | 가능 (`memory: project`) |
| **팀 공유** | 불가 (개인) | 가능 |
| **프로젝트 `.claude/`에 포함** | **아니오** | **예** |

따라서 Auto Memory는 프로젝트의 `.claude/` 하위 하네스가 아닌, **시스템 레벨의 개인 학습 저장소**입니다. 사용자가 직접 설정하거나 관리하는 하네스라기보다는, 모델이 자율적으로 운영하는 보조 시스템에 가깝습니다.

> 이 문서는 `.claude/` 폴더 내에서 **사용자가 직접 구성하는 하네스**에 초점을 맞추고 있으므로, Auto Memory는 참고 정보로만 포함합니다.

---

## 우선순위 정리

### 스킬/커맨드 우선순위
```
Enterprise > Personal (~/.claude/) > Project (.claude/) > Plugin
같은 이름: Skill > Command
```

### 에이전트 우선순위
```
--agents CLI flag > .claude/agents/ > ~/.claude/agents/ > Plugin agents/
```

### 설정 우선순위
```
Managed Policy > User (~/.claude/) > Project (.claude/) > Local (.claude/*.local.json)
```

### CLAUDE.md 로딩 순서
```
Managed Policy → User (~/.claude/CLAUDE.md) → 상위 디렉토리 → 현재 디렉토리
하위 디렉토리의 CLAUDE.md는 해당 디렉토리 파일 작업 시 on-demand 로드
```

---

## 빠른 시작 체크리스트

프로젝트에 하네스를 처음 설정할 때:

```bash
# 1. 기본 구조 생성
mkdir -p .claude/{skills,agents,rules}

# 2. 프로젝트 지시사항
claude  # 실행 후 /init

# 3. 첫 스킬 생성
mkdir -p .claude/skills/my-first-skill
# SKILL.md 작성

# 4. 첫 에이전트 생성
# /agents 명령 사용 또는 직접 .claude/agents/my-agent.md 작성

# 5. 규칙 추가
# .claude/rules/my-rule.md 작성

# 6. 설정 조정
# .claude/settings.json 편집
```

---

## 참고 자료

- [Skills 공식 문서](https://code.claude.com/docs/en/skills)
- [Subagents 공식 문서](https://code.claude.com/docs/en/sub-agents)
- [Hooks 공식 문서](https://code.claude.com/docs/en/hooks)
- [Memory 공식 문서](https://code.claude.com/docs/en/memory)
- [MCP 공식 문서](https://code.claude.com/docs/en/mcp)
- [Settings 공식 문서](https://code.claude.com/docs/en/settings)
- [프레임워크별 모범사례](./05-framework-best-practices.md) — Vue.js / React.js / Spring Boot 예시
