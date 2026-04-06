# AIDLC 심화 가이드

## AIDLC란?

AIDLC(AI-Driven Development Life Cycle)는 AI 코딩 어시스턴트와 함께 소프트웨어를 개발하는 구조화된 방법론입니다.

기존 SDLC(Software Development Life Cycle)가 사람 중심의 개발 프로세스라면, AIDLC는 AI가 각 단계를 주도하되 사람이 의사결정과 승인을 담당하는 협업 모델입니다.

### 핵심 철학

- AI가 분석하고 제안하면, 사람이 검토하고 승인한다
- 단순한 작업은 빠르게, 복잡한 작업은 철저하게 — 적응형 깊이 조절
- 모든 결정과 대화는 감사 로그(audit.md)에 기록된다
- 각 단계마다 사용자 승인 없이는 다음 단계로 넘어가지 않는다

---

## 3단계 라이프사이클

AIDLC는 세 개의 Phase로 구성됩니다:

```
┌─────────────────────────────────────────────────────────────────┐
│                        사용자 요청                                │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ▼
  ╔══════════════════════════════════════════════════════════════╗
  ║  🔵 INCEPTION PHASE — 무엇을, 왜 만드는가                      ║
  ║                                                              ║
  ║  Workspace Detection → Reverse Engineering → Requirements    ║
  ║  → User Stories → Workflow Planning → Application Design     ║
  ║  → Units Generation                                          ║
  ╚══════════════════════════════════════════════════════════════╝
                           │
                           ▼
  ╔══════════════════════════════════════════════════════════════╗
  ║  🟢 CONSTRUCTION PHASE — 어떻게 만드는가                       ║
  ║                                                              ║
  ║  [Unit별 반복]                                                ║
  ║  Functional Design → NFR Requirements → NFR Design           ║
  ║  → Infrastructure Design → Code Generation                   ║
  ║                                                              ║
  ║  [전체] Build and Test                                        ║
  ╚══════════════════════════════════════════════════════════════╝
                           │
                           ▼
  ╔══════════════════════════════════════════════════════════════╗
  ║  🟡 OPERATIONS PHASE — 어떻게 배포하고 운영하는가 (향후 확장)     ║
  ╚══════════════════════════════════════════════════════════════╝
```

---

## Phase 1: INCEPTION (기획)

목적: WHAT과 WHY를 결정합니다.

### Stage 상세

#### 1. Workspace Detection (항상 실행)

프로젝트 상태를 자동 감지합니다.

- 기존 `aidlc-state.md`가 있으면 → 이전 세션 재개
- 기존 코드가 있으면 → Brownfield (기존 프로젝트)
- 코드가 없으면 → Greenfield (신규 프로젝트)

#### 2. Reverse Engineering (조건부 — Brownfield만)

기존 코드베이스를 분석하여 문서화합니다.

생성되는 산출물:
- 비즈니스 개요 및 트랜잭션 분석
- 아키텍처 문서
- API 문서
- 컴포넌트 인벤토리
- 기술 스택 및 의존성 문서

#### 3. Requirements Analysis (항상 실행 — 적응형 깊이)

요구사항을 분석합니다. 복잡도에 따라 깊이가 달라집니다:

| 깊이 | 조건 | 내용 |
|------|------|------|
| Minimal | 단순하고 명확한 요청 | 의도 분석만 문서화 |
| Standard | 보통 복잡도 | 기능/비기능 요구사항 수집 |
| Comprehensive | 복잡하고 고위험 | 추적성 포함 상세 요구사항 |

#### 4. User Stories (조건부)

사용자 관점의 스토리를 작성합니다.

실행 조건:
- ✅ 새로운 사용자 대면 기능
- ✅ 여러 사용자 유형이 관련됨
- ✅ 복잡한 비즈니스 요구사항
- ❌ 순수 내부 리팩토링
- ❌ 단순 버그 수정

2단계로 진행:
1. Planning — 스토리 계획 + 질문 수집 + 승인
2. Generation — 승인된 계획에 따라 스토리 + 페르소나 생성

#### 5. Workflow Planning (항상 실행)

어떤 단계를 어떤 깊이로 실행할지 계획합니다.

- 이전 단계의 모든 산출물을 로드
- 각 Phase의 실행 여부와 깊이 결정
- 워크플로우 시각화 생성
- 사용자가 계획을 검토하고 단계를 추가/제외 가능

#### 6. Application Design (조건부)

컴포넌트, 서비스, 메서드 수준의 설계를 수행합니다.

실행 조건:
- ✅ 새로운 컴포넌트/서비스 필요
- ✅ 비즈니스 규칙 정의 필요
- ❌ 기존 컴포넌트 내 변경만 있는 경우

#### 7. Units Generation (조건부)

시스템을 여러 작업 단위(Unit)로 분해합니다.

실행 조건:
- ✅ 여러 서비스/모듈 필요
- ✅ 복잡한 시스템 분해 필요
- ❌ 단일 컴포넌트 구현

---

## Phase 2: CONSTRUCTION (구현)

목적: HOW를 결정하고 실제로 만듭니다.

### Unit별 반복 루프

각 Unit에 대해 순서대로 실행합니다:

```
Unit 1                    Unit 2                    Unit N
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│ Functional Design│     │ Functional Design│     │ Functional Design│
│ NFR Requirements │     │ NFR Requirements │     │ NFR Requirements │
│ NFR Design       │     │ NFR Design       │     │ NFR Design       │
│ Infra Design     │     │ Infra Design     │     │ Infra Design     │
│ Code Generation  │     │ Code Generation  │     │ Code Generation  │
└────────┬─────────┘     └────────┬─────────┘     └────────┬─────────┘
         │                        │                         │
         └────────────────────────┴─────────────────────────┘
                                  │
                                  ▼
                       ┌──────────────────┐
                       │  Build and Test   │
                       └──────────────────┘
```

#### Functional Design (조건부)

데이터 모델, 비즈니스 로직, 비즈니스 규칙을 상세 설계합니다.

#### NFR Requirements (조건부)

성능, 보안, 확장성 등 비기능 요구사항을 평가합니다.

#### NFR Design (조건부)

NFR 패턴을 설계에 반영합니다. NFR Requirements가 실행된 경우에만 실행됩니다.

#### Infrastructure Design (조건부)

클라우드 리소스, 배포 아키텍처를 설계합니다.

#### Code Generation (항상 실행)

코드를 생성합니다. 시작 전 TDD 선택을 받습니다:

| 방식 | 시간/토큰 | 품질 | 권장 상황 |
|------|----------|------|----------|
| TDD | 1.5~2배 | 높음 | 복잡한 비즈니스 로직, 장기 유지보수 |
| Standard | 기본 | 표준 | 프로토타입, 일회성 스크립트 |

2단계로 진행:
1. Planning — 상세 코드 생성 계획 + 체크박스 + 승인
2. Generation — 승인된 계획에 따라 코드 생성

#### Build and Test (항상 실행)

모든 Unit 완료 후 빌드 및 테스트 지침을 생성합니다:
- 빌드 지침
- 단위 테스트
- 통합 테스트
- 성능 테스트 (해당 시)

---

## Phase 3: OPERATIONS (운영)

현재 placeholder 상태이며, 향후 다음 기능이 추가될 예정입니다:
- 배포 계획 및 실행
- 모니터링/관측성 설정
- 인시던트 대응 절차

---

## 적응형 워크플로우 원칙

AIDLC의 핵심은 "워크플로우가 작업에 맞춰 적응한다"는 것입니다.

AI가 다음 요소를 분석하여 어떤 단계가 필요한지 판단합니다:
1. 사용자의 의도와 명확성
2. 기존 코드베이스 상태
3. 변경의 복잡도와 범위
4. 리스크와 영향도

### 예시: 단순 버그 수정

```
Workspace Detection → Requirements Analysis (Minimal) → Workflow Planning
→ Code Generation → Build and Test
```

대부분의 조건부 단계를 건너뛰고 핵심만 실행합니다.

### 예시: 새로운 마이크로서비스 추가

```
Workspace Detection → Reverse Engineering → Requirements Analysis (Comprehensive)
→ User Stories → Workflow Planning → Application Design → Units Generation
→ [Unit별] Functional Design → NFR Requirements → NFR Design
→ Infrastructure Design → Code Generation
→ Build and Test
```

모든 단계를 철저하게 실행합니다.

---

## 산출물 디렉토리 구조

AIDLC가 생성하는 모든 문서는 `aidlc-docs/`에 저장됩니다.
애플리케이션 코드는 워크스페이스 루트에 생성됩니다.

```
프로젝트 루트/
├── [애플리케이션 코드]           ← 실제 코드는 여기
│
└── aidlc-docs/                  ← 문서만 여기
    ├── aidlc-state.md           ← 현재 워크플로우 상태 (진행률 추적)
    ├── audit.md                 ← 모든 대화/결정의 감사 로그
    ├── inception/
    │   ├── plans/               ← 실행 계획
    │   ├── reverse-engineering/ ← 기존 코드 분석 (Brownfield)
    │   ├── requirements/        ← 요구사항 문서
    │   ├── user-stories/        ← 유저 스토리 + 페르소나
    │   └── application-design/  ← 컴포넌트/서비스 설계
    ├── construction/
    │   ├── plans/               ← 코드 생성 계획
    │   ├── {unit-name}/         ← Unit별 설계 문서
    │   │   ├── functional-design/
    │   │   ├── nfr-requirements/
    │   │   ├── nfr-design/
    │   │   ├── infrastructure-design/
    │   │   └── code/            ← 코드 요약 (마크다운)
    │   └── build-and-test/      ← 빌드/테스트 지침
    └── operations/              ← (향후 확장)
```

---

## 핵심 규칙 파일 위치

AIDLC 규칙은 AI 도구에 따라 다른 경로에서 로드됩니다:

| AI 도구 | 규칙 경로 |
|---------|----------|
| Kiro IDE / CLI | `.kiro/aws-aidlc-rule-details/` |
| Claude Code / Cursor / Cline | `.aidlc-rule-details/` |
| Amazon Q Developer | `.amazonq/aws-aidlc-rule-details/` |

규칙 파일 구조:

```
aws-aidlc-rule-details/
├── common/              ← 전 단계 공통
│   ├── process-overview.md      ← 워크플로우 전체 개요
│   ├── welcome-message.md       ← 시작 안내 메시지
│   ├── session-continuity.md    ← 세션 재개 방법
│   ├── content-validation.md    ← 문서 검증 규칙
│   ├── question-format-guide.md ← 질문 형식 (A/B/C/D/E 객관식)
│   ├── terminology.md           ← 용어 정의
│   ├── depth-levels.md          ← 분석 깊이 수준
│   ├── error-handling.md        ← 에러 처리
│   └── overconfidence-prevention.md ← AI 과신 방지
├── inception/           ← 기획 단계별 상세 규칙
├── construction/        ← 구현 단계별 상세 규칙
├── operations/          ← 운영 단계 (placeholder)
└── extensions/          ← 선택적 확장 (보안 등)
```

---

## 확장(Extensions) 시스템

AIDLC는 opt-in 방식의 확장 규칙을 지원합니다.

작동 방식:
1. 워크플로우 시작 시 `extensions/` 디렉토리의 `*.opt-in.md` 파일만 로드
2. Requirements Analysis 단계에서 사용자에게 활성화 여부를 질문
3. 사용자가 opt-in하면 해당 확장의 전체 규칙 파일을 로드
4. opt-out하면 규칙 파일을 로드하지 않아 context 절약

현재 제공되는 확장:
- `security/baseline/` — 보안 기준선 규칙

---

## 질문 형식

AIDLC에서 AI가 질문할 때는 반드시 객관식 형식을 사용합니다:

```markdown
🔍 질문 제목

A) 선택지 1 — 설명
B) 선택지 2 — 설명
C) 선택지 3 — 설명
D) 선택지 4 — 설명
E) 기타 (직접 입력)

[Answer]:
```

- 질문은 `.md` 파일에 작성됩니다 (채팅 인라인이 아님)
- `[Answer]:` 태그에 답변을 기입합니다
- E 옵션으로 제공된 선택지 외의 답변도 가능합니다

---

## 세션 연속성

AIDLC는 세션 간 작업 상태를 유지합니다.

재개 시 동작:
1. `aidlc-state.md`를 읽어 현재 상태 파악
2. 이전 단계의 산출물을 자동 로드
3. 사용자에게 재개 옵션 제시:
   - A) 중단된 곳에서 계속
   - B) 이전 단계 검토

---

## 감사 로그 (audit.md)

모든 사용자 입력과 AI 응답이 타임스탬프와 함께 기록됩니다.

```markdown
## [단계명]
**Timestamp**: 2026-03-29T10:00:00Z
**User Input**: "원본 그대로 기록 — 요약하지 않음"
**AI Response**: "AI의 응답 또는 수행한 작업"
**Context**: 단계, 액션, 결정 사항
---
```

핵심 규칙:
- 사용자 입력은 절대 요약하지 않고 원문 그대로 기록
- 모든 승인 프롬프트와 응답을 기록
- audit.md는 항상 append 방식으로 수정 (전체 덮어쓰기 금지)

---

## 다른 AI 도구에서 AIDLC 사용하기

이 프로젝트는 여러 AI 도구에서 AIDLC를 사용할 수 있도록 구성되어 있습니다:

| 도구 | 설정 위치 | 워크플로우 진입점 |
|------|----------|-----------------|
| Kiro IDE | `.kiro/steering/` 자동 로드 | AGENTS.md |
| Kiro CLI | `.kiro/agents/aidlc-worker.json` | Custom Agent |
| Claude Code CLI | `.claude/CLAUDE.md` 자동 로드 | `/aidlc` 커맨드 |
| Cursor / Cline | `.aidlc-rule-details/` | 프로젝트 규칙 |

Claude Code CLI에서의 사용법은 `.claude/README.md`를 참조하세요.
