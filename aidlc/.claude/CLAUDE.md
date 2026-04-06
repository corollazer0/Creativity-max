# AIDLC Workshop — Claude Code Project Guide

## 프로젝트 개요

AI-Driven Development Life Cycle (AIDLC) 워크샵 프로젝트.
AI와 대화하며 구조화된 소프트웨어 개발 워크플로우(Inception → Construction → Operations)를 수행합니다.

## 언어

- 한국어로 응답 (기술 용어는 영어 유지: API, function, class 등)

## AIDLC 워크플로우

소프트웨어 개발 요청 시 반드시 AIDLC 워크플로우를 따릅니다.

### 규칙 파일 로드 순서

1. `.aidlc-rule-details/` 디렉토리에서 상세 규칙을 로드합니다
2. 워크플로우 시작 시 공통 규칙을 먼저 로드합니다:
   - `common/process-overview.md`
   - `common/session-continuity.md`
   - `common/content-validation.md`
   - `common/question-format-guide.md`
3. 각 단계 실행 전 해당 단계의 상세 규칙 파일을 로드합니다

### 워크플로우 흐름

**Inception Phase** (기획 — WHAT & WHY):
- Workspace Detection (항상) → Reverse Engineering (Brownfield만)
- → Requirements Analysis (항상) → User Stories (조건부)
- → Workflow Planning (항상) → Application Design (조건부)
- → Units Generation (조건부)

**Construction Phase** (구현 — HOW):
- Unit별: Functional Design → NFR → Code Generation (항상)
- 전체: Build and Test (항상)

### 핵심 규칙

- 모든 단계에서 사용자 승인 필수 — 승인 없이 다음 단계 진행 금지
- 모든 사용자 입력과 AI 응답을 `aidlc-docs/audit.md`에 타임스탬프와 함께 기록
- 사용자 입력은 원문 그대로 기록 (요약 금지)
- audit.md는 append 방식으로만 수정 (전체 덮어쓰기 금지)
- 질문은 객관식 형식(A/B/C/D/E)으로 `.md` 파일에 작성
- Mermaid 다이어그램, ASCII art 생성 전 content-validation.md 규칙 검증

### 세션 재개

기존 프로젝트 감지 시:
1. `aidlc-docs/aidlc-state.md` 읽기
2. 이전 단계 산출물 자동 로드
3. 사용자에게 재개 옵션 제시

## 디렉토리 구조

```
프로젝트 루트/
├── [애플리케이션 코드]        ← 코드는 여기 (aidlc-docs 아님)
├── aidlc-docs/               ← AIDLC 문서만 여기
│   ├── aidlc-state.md
│   ├── audit.md
│   ├── inception/
│   └── construction/
├── .aidlc-rule-details/      ← AIDLC 상세 규칙 (Claude Code용)
├── .claude/                  ← Claude Code 설정
└── .kiro/                    ← Kiro 설정
```

## Commands

- build: `cd frontend && npm run build`
- test: `cd frontend && npm run test`
- lint: `cd frontend && npm run lint`
- e2e: `cd frontend && npx playwright test`
- java build: `cd backend-java && ./gradlew build`
- java test: `cd backend-java && ./gradlew test`

## 기술 스택

- Frontend: React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand, TanStack Query
- Backend: Java (Spring Boot), Python
- Testing: Vitest, Playwright, Storybook
- Mock: MSW (Mock Service Worker)

## 보안

- API 키, 비밀번호를 코드에 직접 포함하지 않음
- 환경 변수 또는 AWS Secrets Manager 사용
