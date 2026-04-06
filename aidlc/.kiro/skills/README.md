# AI-Driven Hub — Agent Skills 가이드

## 1. 적용된 스킬 목록

| # | 스킬 | 출처 | 역할 | 적용 사유 |
|---|------|------|------|-----------|
| 1 | **react-best-practices** | vercel-labs/agent-skills (245K installs) | React/Next.js 성능 최적화 | 64개 규칙, 8개 카테고리. 워터폴 제거, 번들 최적화, 리렌더 방지 등 프론트엔드 성능의 핵심 영역을 커버. 프로젝트가 React 19 + Vite 기반이므로 직접 해당 |
| 2 | **composition-patterns** | vercel-labs/agent-skills (90K installs) | React 컴포넌트 구조 설계 | 10개 규칙. boolean prop 남용 방지, compound component, Context 설계 등. react-best-practices가 "성능"이라면 이 스킬은 "구조". React 19 API(use() 등) 대응 포함 |
| 3 | **web-design-guidelines** | vercel-labs/agent-skills (196K installs) | 접근성/UX 감사 | 100+ 규칙. 시맨틱 HTML, ARIA, 포커스 상태, 키보드 내비게이션 등. 생성된 UI 코드가 웹 표준을 준수하는지 검증하는 감사 도구 역할 |
| 4 | **shadcn-ui** | google-labs-code/stitch-skills (40K installs) | shadcn/ui 컴포넌트 사용법 | 프로젝트 기술 스택이 Tailwind CSS v4 + shadcn/ui. CLI 설치, cn() 유틸리티, cva 변형 시스템, 테마 커스터마이징 등 shadcn 특화 가이드 |
| 5 | **playwright-best-practices** | currents-dev (15K installs) | E2E/컴포넌트/API 테스트 | 59개 reference 파일. POM, flaky test 디버깅, CI/CD, 접근성 테스트, 모바일 테스트 등 Playwright 전 영역 커버. 프로젝트 E2E 테스트 프레임워크로 Playwright 사용 예정 |

## 2. 스킬 간 역할 분담

```
코드 작성 시:
  ┌─────────────────────────┐
  │ react-best-practices    │ → "성능 좋은 코드인가?"
  │ composition-patterns    │ → "구조가 확장 가능한가?"
  │ shadcn-ui               │ → "shadcn/ui를 올바르게 사용했는가?"
  └─────────────────────────┘

코드 리뷰/감사 시:
  ┌─────────────────────────┐
  │ web-design-guidelines   │ → "접근성/UX 기준을 충족하는가?"
  └─────────────────────────┘

테스트 작성 시:
  ┌─────────────────────────┐
  │ playwright-best-practices│ → "테스트가 안정적이고 올바른가?"
  └─────────────────────────┘
```

## 3. 탈락한 스킬 후보

| 스킬 | 출처 | 설치 수 | 탈락 사유 |
|------|------|---------|-----------|
| **frontend-design** | anthropics/skills | 197K | web-design-guidelines와 접근성 영역 중복. 핵심 기능인 "미학적 방향 선택"이 이미 확정된 디자인 시스템(Tailwind v4 + shadcn/ui + starter-kit tokens)과 충돌 위험. 감사 도구(web-design-guidelines) vs 생성 도구(frontend-design)의 동시 트리거 시 상충하는 지시 발생 가능 |
| **Vitest 전용 스킬** | (존재하지 않음) | - | 2026년 3월 기준 Vitest 전용 베스트 프랙티스 스킬이 에코시스템에 존재하지 않음. 대안으로 obra/superpowers의 test-driven-development(33K)가 있으나 TDD 일반론이라 Vitest 특화 가치 부족 |

## 4. Agent Skills 표준 — Claude vs Kiro

### 4.1 Agent Skills란?

Agent Skills는 AI 에이전트에게 특정 작업 수행 방법을 가르치는 **텍스트 기반 지식 패키지**입니다.
코드가 아닌 **지시문(instructions)**이며, 에이전트가 읽고 따르는 "레시피"입니다.

핵심 파일 구조:
```
skill-name/
├── SKILL.md          # 필수: 메타데이터 + 지시문 (에이전트가 읽는 본체)
├── rules/            # 선택: 개별 규칙 파일
├── resources/        # 선택: 참조 문서
├── scripts/          # 선택: 헬퍼 스크립트
└── examples/         # 선택: 코드 예시
```

SKILL.md 필수 구조:
```yaml
---
name: skill-name                    # 고유 식별자 (소문자, 하이픈)
description: 스킬 설명과 트리거 조건  # 에이전트가 "이 스킬을 활성화할지" 판단하는 핵심
---

# 스킬 제목
[에이전트가 따를 지시문, 예시, 가이드라인]
```

### 4.2 스킬 로딩 3단계 (공통 원리)

```
1. Browse  — 에이전트가 사용 가능한 스킬 목록(이름 + description)을 봄
2. Load    — 현재 작업에 해당하는 스킬의 SKILL.md 전체를 읽음
3. Use     — 지시문을 따르고, 필요 시 rules/resources/ 하위 파일을 추가 참조
```

이 3단계는 Claude와 Kiro 모두 동일한 원리입니다.

### 4.3 Claude Code에서의 세팅

#### 디렉토리 구조
```
project-root/
├── .claude/
│   └── skills/                    # Claude Code 스킬 디렉토리
│       ├── react-best-practices/
│       │   ├── SKILL.md
│       │   └── rules/
│       ├── shadcn-ui/
│       │   ├── SKILL.md
│       │   └── resources/
│       └── playwright-best-practices/
│           ├── SKILL.md
│           └── core/
├── .github/
│   └── skills/                    # GitHub Copilot/VS Code 호환 위치
│       └── ...
└── CLAUDE.md                      # 프로젝트 전체 지시문 (선택)
```

#### 설치 방법

**방법 A: skills CLI 사용 (권장)**
```bash
npx skills add vercel-labs/agent-skills          # react-best-practices 등
npx skills add currents-dev/playwright-best-practices-skill
npx skills add google-labs-code/stitch-skills     # shadcn-ui
```

**방법 B: 수동 복사**
```bash
mkdir -p .claude/skills/react-best-practices
cp -r source/SKILL.md source/rules/ .claude/skills/react-best-practices/
```

**방법 C: Plugin Marketplace**
```
# Claude Code 내에서
/plugin marketplace add anthropics/skills
/plugin install example-skills@anthropic-agent-skills
```

#### 동작 원리
- Claude Code는 `.claude/skills/` 하위의 모든 `SKILL.md`를 자동 인식
- 각 SKILL.md의 `description` 필드를 기반으로 현재 작업과의 관련성 판단
- 관련 있으면 SKILL.md 전체를 컨텍스트에 로드
- SKILL.md 내에서 참조하는 상대 경로 파일(rules/, resources/)을 필요 시 추가 로드

### 4.4 Kiro CLI에서의 세팅

#### 디렉토리 구조 (본 프로젝트 적용 방식)
```
project-root/
├── .kiro/
│   ├── steering/                  # 매 대화마다 자동 로드 (항상 인식)
│   │   ├── aws-aidlc-rules/       # AIDLC 워크플로우
│   │   └── frontend-skills/       # 스킬 트리거 요약 (SKILL.md 경량화 버전)
│   │       ├── react-best-practices.md
│   │       ├── composition-patterns.md
│   │       ├── web-design-guidelines.md
│   │       ├── shadcn-ui.md
│   │       └── playwright-best-practices.md
│   │
│   ├── skills/                    # on-demand 참조 (자동 로드 안됨)
│   │   ├── react-best-practices/
│   │   │   ├── AGENTS.md          # 전체 규칙 컴파일본
│   │   │   └── rules/ (66개)
│   │   ├── composition-patterns/
│   │   │   ├── AGENTS.md
│   │   │   └── rules/ (10개)
│   │   ├── web-design-guidelines/
│   │   │   └── command.md
│   │   ├── shadcn-ui/
│   │   │   ├── SKILL.md
│   │   │   ├── resources/
│   │   │   └── examples/
│   │   └── playwright-best-practices/
│   │       ├── SKILL.md
│   │       ├── core/
│   │       ├── advanced/
│   │       ├── testing-patterns/
│   │       ├── debugging/
│   │       ├── frameworks/
│   │       ├── infrastructure-ci-cd/
│   │       ├── architecture/
│   │       └── browser-apis/
│   │
│   └── settings/
│       └── mcp.json               # Playwright MCP 등
```

#### Claude Code와의 핵심 차이

| 항목 | Claude Code | Kiro CLI |
|------|-------------|----------|
| 스킬 위치 | `.claude/skills/` | `.kiro/skills/` (규칙 본체) + `.kiro/steering/` (트리거) |
| 자동 인식 | SKILL.md의 name/description으로 자동 | steering 디렉토리 파일이 매 대화 자동 로드 |
| 컨텍스트 관리 | 플랫폼이 자동 관리 | 2계층 분리 — steering(경량 요약)은 항상, skills(전체 규칙)은 on-demand |
| 설치 도구 | `npx skills add` 또는 Plugin | 수동 복사 (skills CLI는 Kiro도 지원하나 steering 분리는 수동) |

#### 왜 2계층으로 분리했는가

Kiro의 steering은 매 대화마다 전체 내용이 컨텍스트에 로드됩니다.
AGENTS.md(92KB) 같은 대용량 파일을 steering에 넣으면 매 요청마다 컨텍스트를 과도하게 소비합니다.

따라서:
- **steering**: 스킬 이름, 트리거 조건, 참조 경로만 포함 (~1-2KB/스킬)
- **skills**: 전체 규칙 본체 (에이전트가 필요할 때만 파일을 읽어서 참조)

이 구조는 Claude Code의 "Browse → Load → Use" 3단계를 Kiro에서 수동으로 구현한 것입니다.

### 4.5 스킬 동작 원리 — 실제 예시

#### 예시 1: React 컴포넌트 작성 요청

**사용자 프롬프트:**
```
사용자 목록을 보여주는 React 컴포넌트를 만들어줘.
서버에서 데이터를 fetch하고 로딩/에러 상태를 처리해야 해.
shadcn/ui의 Table 컴포넌트를 사용해줘.
```

**에이전트 내부 동작:**
```
1. [Browse] steering/frontend-skills/ 의 5개 요약 파일을 이미 인식한 상태

2. [Match] 프롬프트 분석 → 트리거 조건 매칭:
   - "React 컴포넌트" → react-best-practices ✅ (description: "writing React components")
   - "React 컴포넌트" → composition-patterns ✅ (description: "component architecture")
   - "shadcn/ui Table" → shadcn-ui ✅ (description: "installing components")
   - "테스트" 언급 없음 → playwright-best-practices ❌
   - "리뷰/감사" 요청 아님 → web-design-guidelines ❌

3. [Load] 매칭된 스킬의 상세 규칙 파일을 읽음:
   - .kiro/skills/react-best-practices/rules/async-parallel.md (Promise.all 사용)
   - .kiro/skills/react-best-practices/rules/client-swr-dedup.md (SWR 데이터 페칭)
   - .kiro/skills/react-best-practices/rules/rerender-memo.md (리렌더 최적화)
   - .kiro/skills/shadcn-ui/resources/component-catalog.md (Table 컴포넌트 사용법)
   - .kiro/skills/shadcn-ui/SKILL.md (cn() 유틸리티, 컴포지션 패턴)

4. [Use] 규칙을 적용하여 코드 생성:
   - SWR로 데이터 페칭 (client-swr-dedup 규칙)
   - 독립 요청은 Promise.all (async-parallel 규칙)
   - shadcn Table + cn() 사용 (shadcn-ui 규칙)
   - 컴포넌트 분리 (composition-patterns 규칙)
```

#### 예시 2: UI 접근성 리뷰 요청

**사용자 프롬프트:**
```
방금 만든 사용자 목록 컴포넌트의 접근성을 리뷰해줘
```

**에이전트 내부 동작:**
```
1. [Match] "접근성 리뷰" → web-design-guidelines ✅
   (description: "check accessibility", "audit design", "review UX")

2. [Load] .kiro/skills/web-design-guidelines/command.md 전체 읽기

3. [Use] 100+ 규칙 대비 코드 검사:
   - 시맨틱 HTML 사용 여부
   - ARIA 속성 적절성
   - 키보드 내비게이션 가능 여부
   - 포커스 상태 표시 여부
   → file:line 형식으로 결과 보고
```

#### 예시 3: E2E 테스트 작성 요청

**사용자 프롬프트:**
```
사용자 목록 페이지의 E2E 테스트를 Playwright로 작성해줘
```

**에이전트 내부 동작:**
```
1. [Match] "Playwright E2E 테스트" → playwright-best-practices ✅
   (description: "writing Playwright tests")

2. [Load] SKILL.md의 Decision Tree에 따라:
   - "Writing E2E test" → core/test-suite-structure.md, core/locators.md, core/assertions-waiting.md
   - React 앱 → frameworks/react.md

3. [Use] 규칙 적용:
   - getByRole, getByTestId 등 안정적 locator 사용 (locators.md)
   - auto-retrying assertion 사용 (assertions-waiting.md)
   - Page Object Model 패턴 적용 (page-object-model.md)
   - data-testid 속성 활용 (AIDLC code-generation의 Automation Friendly 규칙과 연계)
```

#### 예시 4: 스킬이 트리거되지 않는 경우

**사용자 프롬프트:**
```
Java Backend의 JWT 인증 로직을 구현해줘
```

**에이전트 내부 동작:**
```
1. [Match] steering/frontend-skills/ 5개 스킬 모두 트리거 조건 불일치:
   - "Java Backend" → 프론트엔드 스킬 해당 없음
   - "JWT 인증" → 프론트엔드 스킬 해당 없음

2. [Skip] 모든 프론트엔드 스킬 비활성화

3. [Fallback] AIDLC 워크플로우(steering/aws-aidlc-rules/)와
   에이전트 기본 지식으로 Java 코드 생성
```

## 5. 스킬 관리 가이드

### 새 스킬 추가 시 체크리스트

1. 기존 스킬과 영역 중복 여부 확인
2. 프로젝트 기술 스택과의 관련성 확인
3. `.kiro/skills/`에 전체 규칙 파일 복사
4. `.kiro/steering/frontend-skills/`에 경량 요약 파일 작성 (트리거 조건 + 참조 경로)
5. 커밋

### 스킬 비활성화

steering에서 해당 .md 파일을 삭제하면 에이전트가 더 이상 인식하지 않습니다.
skills/ 디렉토리의 규칙 파일은 남겨두어도 자동 로드되지 않으므로 무해합니다.

### 스킬 업데이트

원본 저장소에서 최신 버전을 다운로드하여 `.kiro/skills/` 하위 파일을 교체합니다.
steering의 요약 파일은 트리거 조건이 변경된 경우에만 업데이트합니다.
