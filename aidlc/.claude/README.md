# .claude 디렉토리 가이드

## 이 폴더는 뭔가요?

`.claude/`는 Claude Code CLI에서 AIDLC 워크플로우를 수행하기 위한 설정 디렉토리입니다.
Claude Code가 세션 시작 시 `CLAUDE.md`를 자동으로 로드하여 프로젝트 규칙을 인식합니다.

## 폴더 구조

```
.claude/
├── CLAUDE.md                          ← 프로젝트 가이드 (세션 시작 시 자동 로드)
├── settings.json                      ← 권한, 환경변수 설정
├── agents/                            ← 서브에이전트 (Task tool로 호출)
│   ├── aidlc-worker.md                ← 질문 파일 답변 에이전트
│   └── aidlc-sync.md                  ← Git 동기화 + 설계 문서 갱신 에이전트
└── skills/                            ← 스킬 (슬래시 커맨드 + 자동 참조 지식)
    ├── aidlc/SKILL.md                 ← /aidlc — AIDLC 워크플로우 시작
    ├── aidlc-resume/SKILL.md          ← /aidlc-resume — 기존 세션 재개
    ├── aidlc-answer/SKILL.md          ← /aidlc-answer — 질문 파일 답변
    ├── frontend-guidelines/SKILL.md   ← 프론트엔드 가이드라인 (자동 참조)
    ├── react-best-practices/          ← 64개 React 최적화 규칙
    ├── composition-patterns/          ← 컴포넌트 합성 패턴
    ├── playwright-best-practices/     ← E2E 테스트 가이드
    ├── shadcn-ui/                     ← shadcn/ui 컴포넌트 가이드
    └── web-design-guidelines/         ← 웹 디자인/접근성 가이드
```

## 사용법

### AIDLC 워크플로우 시작

```bash
claude
> /aidlc 사용자 인증 기능을 추가해주세요
```

### 기존 세션 재개

```bash
> /aidlc-resume
```

### 질문 파일 답변

```bash
> /aidlc-answer aidlc-docs/inception/requirements/requirement-verification-questions.md
```

## 파일별 역할

| 파일 | 호출 방식 | 역할 |
|------|----------|------|
| `CLAUDE.md` | 자동 로드 | 프로젝트 가이드 (AIDLC 규칙, 기술 스택, 디렉토리 구조) |
| `settings.json` | 자동 적용 | 허용/차단 명령어, 환경변수 |
| `agents/aidlc-worker.md` | Task tool | 질문 파일 답변 서브에이전트 |
| `agents/aidlc-sync.md` | Task tool | Git 동기화 + 설계 문서 갱신 서브에이전트 |
| `skills/aidlc/` | `/aidlc` | AIDLC 워크플로우 시작 (수동 호출만) |
| `skills/aidlc-resume/` | `/aidlc-resume` | 세션 재개 (수동 호출만) |
| `skills/aidlc-answer/` | `/aidlc-answer` | 질문 답변 (수동 호출만) |
| `skills/frontend-guidelines/` | 자동 참조 | 프론트엔드 코드 작성 시 Claude가 자동 로드 |
| `skills/react-best-practices/` | 자동 참조 | React 최적화 규칙 |
| `skills/playwright-best-practices/` | 자동 참조 | E2E 테스트 가이드 |

## AIDLC 규칙 파일

Claude Code는 `.aidlc-rule-details/` (프로젝트 루트)에서 상세 규칙을 로드합니다.

## Kiro와의 대응 관계

| Kiro (`.kiro/`) | Claude Code (`.claude/`) |
|-----------------|--------------------------|
| `steering/` | `skills/` (SKILL.md) |
| `agents/*.json` | `agents/*.md` |
| `settings/` | `settings.json` |
| `skills/` (참조 지식) | `skills/` (참조 지식) |
| `aws-aidlc-rule-details/` | `.aidlc-rule-details/` (프로젝트 루트) |
