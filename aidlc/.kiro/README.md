# .kiro 디렉토리 가이드

## 이 폴더는 뭔가요?

`.kiro/`는 **Kiro** (AI 코딩 어시스턴트)의 설정 디렉토리입니다.
Kiro는 AI와 대화하면서 코드를 작성하고, 설계하고, 리뷰할 수 있는 개발 도구입니다.

이 디렉토리에는 AI가 프로젝트를 이해하고 일관된 방식으로 작업하기 위한 **규칙, 지식, 설정**이 들어 있습니다.

---

## 폴더 구조 한눈에 보기

```
.kiro/
├── settings/          ← Kiro 도구 설정 (LSP, MCP, CLI 옵션)
├── agents/            ← AI 에이전트 정의 (역할, 도구, 프롬프트)
├── steering/          ← AI 행동 규칙 (워크플로우, 코딩 가이드라인)
├── skills/            ← AI 참조 지식 (프레임워크별 베스트 프랙티스)
└── aws-aidlc-rule-details/  ← AIDLC 워크플로우 상세 규칙
```

---

## 1. `settings/` — 도구 설정

Kiro 자체의 동작을 제어하는 설정 파일들입니다.

| 파일 | 역할 |
|------|------|
| `cli.json` | CLI 기능 토글 (체크포인트, TODO 리스트, 지식베이스 등) |
| `lsp.json` | Language Server Protocol 설정 (코드 자동완성, 정의 이동 등) |
| `mcp.json` | 외부 도구 연동 (Context7 문서 검색, Playwright 브라우저 제어) |

---

## 2. `agents/` — AI 에이전트 정의

특정 역할을 수행하는 AI 에이전트를 정의합니다. 각 에이전트는 고유한 프롬프트, 사용 가능한 도구, 모델을 가집니다.

| 파일 | 역할 |
|------|------|
| `aidlc-worker.json` | AIDLC 워크플로우에서 생성된 질문에 답변하는 에이전트 |
| `aidlc-sync-agent.json` | Git 변경사항 분석 및 설계 문서 동기화 에이전트 |
| `language.md` | 모든 에이전트의 응답 언어 설정 (한국어, 기술 용어는 영어 유지) |
| `prompts/` | 각 에이전트의 상세 프롬프트 (행동 지침) |

에이전트 JSON 구조 예시:
```json
{
  "name": "aidlc-worker",
  "prompt": "file://./prompts/aidlc-worker.md",
  "tools": ["read", "write", "glob", "grep", "web_search", "web_fetch"],
  "model": "claude-opus-4.6"
}
```

---

## 3. `steering/` — AI 행동 규칙

AI가 코드를 작성하거나 설계할 때 따라야 할 규칙입니다. Kiro가 대화 시작 시 자동으로 로드합니다.

```
steering/
├── aws-aidlc-rules/
│   └── core-workflow.md       ← AIDLC 개발 워크플로우 전체 정의
└── frontend-skills/
    ├── react-best-practices.md    ← React/Next.js 성능 최적화 규칙
    ├── composition-patterns.md    ← React 컴포넌트 합성 패턴
    ├── playwright-best-practices.md ← E2E 테스트 가이드
    ├── shadcn-ui.md               ← shadcn/ui 컴포넌트 사용 규칙
    └── web-design-guidelines.md   ← 웹 UI/접근성 가이드라인
```

- `aws-aidlc-rules/`: AIDLC(AI-Driven Development Life Cycle) 워크플로우 — 요구사항 분석 → 설계 → 코드 생성 → 테스트까지의 구조화된 개발 프로세스
- `frontend-skills/`: 프론트엔드 코드 작성 시 AI가 참조하는 품질 기준

---

## 4. `skills/` — AI 참조 지식

프레임워크별 베스트 프랙티스, 코드 예제, 상세 규칙이 담긴 지식 라이브러리입니다.
`steering/`의 규칙이 "무엇을 지켜라"라면, `skills/`는 "구체적으로 어떻게"를 담고 있습니다.

```
skills/
├── README.md                      ← Skills 시스템 사용 가이드
├── react-best-practices/          ← 64개 React 최적화 규칙 (8개 카테고리)
│   ├── SKILL.md                   ← 요약 + 진입점
│   └── rules/                     ← 개별 규칙 파일들
├── composition-patterns/          ← React 컴포넌트 합성 패턴
│   ├── SKILL.md
│   └── rules/
├── playwright-best-practices/     ← Playwright E2E 테스트 가이드
│   ├── SKILL.md
│   ├── core/                      ← 로케이터, 어서션, 픽스처, POM
│   ├── advanced/                  ← 인증, 네트워크, 모바일
│   ├── testing-patterns/          ← 접근성, API, 보안 테스트
│   ├── debugging/                 ← 플레이키 테스트, 에러 핸들링
│   ├── frameworks/                ← React, Vue, Angular, Next.js
│   ├── infrastructure-ci-cd/      ← CI/CD, Docker, 병렬 실행
│   ├── architecture/              ← POM vs Fixtures, 모킹 전략
│   └── browser-apis/              ← WebSocket, iframe, Service Worker
├── shadcn-ui/                     ← shadcn/ui 컴포넌트 가이드
│   ├── SKILL.md
│   ├── examples/                  ← 코드 예제 (폼, 테이블, 레이아웃)
│   └── resources/                 ← 설정, 커스터마이징, 마이그레이션
└── web-design-guidelines/         ← 웹 인터페이스 디자인 가이드
    ├── SKILL.md
    └── command.md
```

각 Skill의 `SKILL.md`가 진입점이며, AI는 작업 맥락에 따라 필요한 규칙을 선택적으로 참조합니다.

---

## 5. `aws-aidlc-rule-details/` — AIDLC 워크플로우 상세 규칙

AIDLC(AI-Driven Development Life Cycle)는 AI와 함께 소프트웨어를 개발하는 구조화된 프로세스입니다.
이 디렉토리에는 각 단계의 상세 실행 규칙이 들어 있습니다.

```
aws-aidlc-rule-details/
├── common/                    ← 전 단계 공통 규칙
│   ├── process-overview.md        ← 워크플로우 전체 개요
│   ├── welcome-message.md         ← 시작 시 표시할 안내 메시지
│   ├── session-continuity.md      ← 세션 재개 시 상태 복원 방법
│   ├── content-validation.md      ← 문서 생성 시 검증 규칙
│   ├── question-format-guide.md   ← 질문 형식 (객관식 A/B/C/D)
│   ├── terminology.md             ← 용어 정의
│   ├── depth-levels.md            ← 분석 깊이 (최소/표준/포괄)
│   ├── error-handling.md          ← 에러 처리 가이드
│   ├── ascii-diagram-standards.md ← 다이어그램 작성 표준
│   ├── overconfidence-prevention.md ← AI 과신 방지 규칙
│   └── workflow-changes.md        ← 워크플로우 변경 이력
├── inception/                 ← 기획 단계 규칙
│   ├── workspace-detection.md     ← 프로젝트 상태 감지 (신규/기존)
│   ├── reverse-engineering.md     ← 기존 코드 분석
│   ├── requirements-analysis.md   ← 요구사항 분석
│   ├── user-stories.md            ← 유저 스토리 작성
│   ├── workflow-planning.md       ← 실행 계획 수립
│   ├── application-design.md      ← 애플리케이션 설계
│   └── units-generation.md        ← 작업 단위 분해
├── construction/              ← 구현 단계 규칙
│   ├── functional-design.md       ← 기능 설계
│   ├── nfr-requirements.md        ← 비기능 요구사항
│   ├── nfr-design.md              ← 비기능 설계
│   ├── infrastructure-design.md   ← 인프라 설계
│   ├── code-generation.md         ← 코드 생성
│   ├── tdd-code-generation.md     ← TDD 방식 코드 생성
│   └── build-and-test.md          ← 빌드 및 테스트
├── operations/                ← 운영 단계 (향후 확장 예정)
│   └── operations.md
└── extensions/                ← 선택적 확장 규칙
    └── security/baseline/         ← 보안 기준선 (opt-in 방식)
```

### AIDLC 워크플로우 흐름

```
Inception (기획)          Construction (구현)         Operations (운영)
─────────────────        ─────────────────          ─────────────────
워크스페이스 감지    →    기능 설계            →    (향후 확장)
역공학 (기존 코드)  →    비기능 요구사항
요구사항 분석       →    비기능 설계
유저 스토리         →    인프라 설계
실행 계획           →    코드 생성
애플리케이션 설계   →    빌드 및 테스트
작업 단위 분해
```

---

## 수정해도 되나요?

| 대상 | 수정 가능 여부 |
|------|---------------|
| `settings/` | ✅ 자유롭게 수정 (개인 환경 설정) |
| `agents/` | ✅ 에이전트 추가/수정 가능 |
| `steering/` | ⚠️ 팀 규칙이므로 합의 후 수정 권장 |
| `skills/` | ⚠️ 공유 지식이므로 신중하게 수정 |
| `aws-aidlc-rule-details/` | ❌ AIDLC 프레임워크 규칙 — 수정 비권장 |

---

---

## 6. Claude Code CLI 연동

이 프로젝트는 Claude Code CLI에서도 AIDLC 워크플로우를 수행할 수 있도록 구성되어 있습니다.

```
프로젝트 루트/
├── .claude/                    ← Claude Code 설정
│   ├── CLAUDE.md               ← 프로젝트 가이드 (자동 로드)
│   ├── settings.json           ← 권한/환경변수
│   └── commands/               ← 슬래시 커맨드
│       ├── aidlc.md            ← /aidlc — 워크플로우 시작
│       ├── aidlc-resume.md     ← /aidlc-resume — 세션 재개
│       └── aidlc-answer.md     ← /aidlc-answer — 질문 답변
├── .aidlc-rule-details/        ← AIDLC 상세 규칙 (Claude Code용 복사본)
└── .kiro/                      ← Kiro 설정 (이 디렉토리)
```

사용법:
```bash
claude                          # Claude Code 시작
> /aidlc 로그인 기능 구현해줘     # AIDLC 워크플로우 시작
> /aidlc-resume                 # 기존 세션 재개
```

자세한 내용은 `.claude/README.md`를 참조하세요.

---

## AIDLC 심화 가이드

AIDLC 워크플로우의 상세 설명은 `AIDLC-GUIDE.md`를 참조하세요:
- 3단계 라이프사이클 (Inception / Construction / Operations)
- 각 Stage별 실행 조건과 산출물
- 적응형 워크플로우 원칙
- 질문 형식, 세션 연속성, 감사 로그

---

## 더 알고 싶다면

- AIDLC 심화 가이드: `AIDLC-GUIDE.md`
- AIDLC 워크플로우 전체 흐름: `steering/aws-aidlc-rules/core-workflow.md`
- Skills 시스템 사용법: `skills/README.md`
- Claude Code 설정: `.claude/README.md`
- 프로젝트 전체 안내: 루트의 `README.md`
