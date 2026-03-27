# Frontend Quality Assessment Guide

> 프론트엔드 애플리케이션의 품질을 체계적으로 평가하고 개선점을 도출하는 에이전트용 가이드
> 버전: 1.0.0

---

## 개요

이 가이드는 AI 에이전트가 프론트엔드 프로젝트의 품질을 **사용자 경험**, **기술 품질**, **아키텍처** 3축, 6-Layer로 평가하고, 구체적인 개선 권고를 산출하기 위한 절차서입니다.

### 평가 체계

```
┌─────────────────────────────────────────────────────┐
│                  Frontend Quality                    │
├──────────────┬──────────────────┬───────────────────┤
│  사용자 경험  │    기술 품질      │   아키텍처        │
│  (User)      │    (Engineering)  │   (Architecture)  │
├──────────────┼──────────────────┼───────────────────┤
│ L1 UX        │ L4 Framework     │ L5 Component      │
│   Heuristics │   Best Practices │   Architecture    │
│              │  + Performance   │                   │
│ L2 Web UI    │                  │                   │
│   Guidelines │ L6 Code Quality  │                   │
│              │  + Security      │                   │
│ L3 WCAG 2.2  │  + DX            │                   │
│   Audit      │                  │                   │
└──────────────┴──────────────────┴───────────────────┘
```

### 9개 평가 영역 → 6-Layer 매핑

| # | 평가 영역 | Layer | 비고 |
|---|-----------|-------|------|
| 1 | 사용자 경험 (UX) | L1 | Nielsen 10 Heuristics + Krug 4 Laws |
| 2 | 코드 레벨 UI 규칙 | L2 | Vercel Web Interface Guidelines |
| 3 | 접근성 (Accessibility) | L3 | WCAG 2.2 POUR 원칙 |
| 4 | 프레임워크 베스트 프랙티스 | L4 | React/Vue/Angular 등 해당 프레임워크 |
| 5 | 성능 (Performance) | L4 보충 | 번들 사이즈 실측, Core Web Vitals |
| 6 | 코드 품질 (Code Quality) | L6 | TypeScript, Error Handling, 중복 |
| 7 | 보안 (Security) | L6 보충 | OWASP, CSP, 의존성 취약점 |
| 8 | 컴포넌트 아키텍처 | L5 | Composition 패턴, 상태 관리 |
| 9 | 개발자 경험 (DX) | L6 보충 | Lint, Test, CI/CD, 문서화 |

> i18n(국제화)은 프로젝트 요구사항에 따라 선택적으로 추가

---

## 사전 준비

### 필요 스킬

에이전트가 평가를 수행하기 전에 다음 스킬이 설치되어 있어야 합니다:

| 스킬 | 용도 | 설치 |
|------|------|------|
| `ux-heuristics` | L1 평가 | [wondelai/skills](https://github.com/wondelai/skills) |
| `web-design-guidelines` | L2 평가 | [ui-skills.com](https://www.ui-skills.com/) |
| `wcag-audit-patterns` | L3 평가 | [ui-skills.com](https://www.ui-skills.com/) |
| `react-best-practices` | L4 평가 (React 프로젝트) | [ui-skills.com](https://www.ui-skills.com/) |
| `composition-patterns` | L5 평가 (React 프로젝트) | [ui-skills.com](https://www.ui-skills.com/) |

> Vue/Angular 프로젝트의 경우 L4, L5 스킬을 해당 프레임워크용으로 대체

### 스킬 설치 위치

```
.kiro/skills/          # Kiro IDE/CLI
.claude/skills/        # Claude Code
.cursor/skills/        # Cursor
```

---

## 평가 절차

### Phase 1: 프로젝트 파악

에이전트는 평가 시작 전 다음을 확인합니다:

```
1. 프레임워크 확인: package.json → React/Vue/Angular/Svelte
2. 디렉토리 구조 파악: src/ 하위 구조 (pages, components, hooks, stores, lib)
3. 기술 스택 확인: 상태 관리, 라우팅, UI 라이브러리, 빌드 도구
4. 기존 설정 확인: tsconfig, eslint, prettier, test 설정
5. 핵심 파일 읽기: 라우팅 설정, 레이아웃, 주요 페이지 5~10개, 공통 컴포넌트
```

### Phase 2: 6-Layer 평가 실행

각 Layer를 순서대로 평가합니다. **L1~L3는 반드시 실행**, L4~L6는 프레임워크에 맞게 조정합니다.

---

## L1: UX Heuristics 평가

### 스킬: `ux-heuristics`

### 평가 항목

**Krug's 4 Laws:**

| Law | 평가 질문 |
|-----|-----------|
| Don't Make Me Think | 라벨, CTA, 네비게이션이 자명한가? 사용자가 멈춰서 생각해야 하는 곳은? |
| Clicks | 각 클릭이 고통 없고, 명확하고, 자신감을 주는가? |
| Half the Words | 불필요한 텍스트가 있는가? 에러 메시지가 간결한가? |
| Trunk Test | 아무 페이지에 떨어져도 현재 위치, 주요 섹션, 검색을 즉시 파악할 수 있는가? |

**Nielsen's 10 Heuristics:**

| # | Heuristic | 핵심 체크 |
|---|-----------|-----------|
| H1 | System Status | 로딩, 제출, 스트리밍, 에러 피드백 |
| H2 | Real World Match | 사용자 언어, 용어 일관성, 날짜/숫자 포맷 |
| H3 | User Control | Undo, 취소, 뒤로가기, 이탈 경고 |
| H4 | Consistency | 같은 기능 = 같은 UI, 내부/외부 일관성 |
| H5 | Error Prevention | inline validation, 제약 입력, 기본값 |
| H6 | Recognition vs Recall | 옵션 노출, 최근 항목, URL 상태 반영 |
| H7 | Flexibility | 키보드 단축키, 벌크 액션, 파워 유저 지원 |
| H8 | Minimalist Design | 시각적 계층, 신호 대 잡음 비율 |
| H9 | Error Recovery | 에러 메시지 = what + why + fix |
| H10 | Help | 도움말, 툴팁, 온보딩, contextual help |

### 산출물 형식

각 항목을 0~10으로 스코어링하고, 문제점은 Severity 0~4로 분류합니다.

```markdown
#### H1. Visibility of System Status — 7/10

| 항목 | 상태 | 비고 |
|------|------|------|
| 로딩 상태 | ✅ | Skeleton 사용 |
| 네트워크 에러 | ❌ | 오프라인 감지 없음 (Sev 2) |
```

---

## L2: Web Design Guidelines 평가

### 스킬: `web-design-guidelines`

### 평가 카테고리

| 카테고리 | 핵심 체크 항목 |
|----------|---------------|
| Accessibility | aria-label, semantic HTML, keyboard handlers |
| Focus States | focus-visible, outline-none 대체 여부 |
| Forms | autocomplete, input type, label, placeholder "…", 이탈 경고 |
| Animation | prefers-reduced-motion, transition-all 회피, transform-origin |
| Typography | "…" vs "...", curly quotes, tabular-nums, text-wrap |
| Content Handling | truncate, empty states, long content |
| Images | width/height, loading="lazy", priority |
| Performance | virtualization, layout reads 회피, preconnect |
| Navigation & State | URL 상태 반영, `<Link>` vs onClick, deep-link |
| Touch & Interaction | touch-action, overscroll-behavior, tap-highlight |
| Dark Mode | color-scheme, theme-color meta |
| Anti-patterns | div onClick, outline-none, transition:all, images without dimensions |

### 산출물 형식

`file:line` 형식으로 위반 목록을 작성합니다.

```text
## src/pages/login-page.tsx

src/pages/login-page.tsx:42 — password input missing autocomplete="current-password"
src/pages/login-page.tsx:38 — placeholder missing "…" suffix

## src/components/common/sidebar.tsx

✓ pass
```

---

## L3: WCAG 2.2 접근성 감사

### 스킬: `wcag-audit-patterns`

### 평가 체크리스트

**Perceivable:**
- 1.1.1 이미지 alt 텍스트, 아이콘 aria-label
- 1.3.1 헤딩 계층(h1~h6), 폼 라벨, ARIA landmarks
- 1.4.1 색상만으로 정보 전달하지 않는지
- 1.4.3 대비율 4.5:1 (AA)
- 1.4.10 400% 줌 시 리플로우

**Operable:**
- 2.1.1 모든 기능 키보드 접근 가능
- 2.2.2 애니메이션 prefers-reduced-motion 지원
- 2.4.1 Skip link 존재
- 2.4.2 라우트별 page title
- 2.4.7 포커스 인디케이터 가시성

**Understandable:**
- 3.1.1 html lang 속성
- 3.2.3 일관된 네비게이션
- 3.3.1 에러 식별 + aria-describedby 연결
- 3.3.2 라벨, 필수 필드 표시

**Robust:**
- 4.1.2 커스텀 위젯 name/role/value
- 4.1.3 상태 메시지 aria-live

### 산출물 형식

```markdown
| WCAG 기준 | Level | 상태 | 비고 |
|-----------|-------|------|------|
| 2.4.1 Bypass Blocks | A | ❌ | skip link 없음 |
| 2.4.2 Page Titled | A | ❌ | 라우트별 title 없음 |
```

---

## L4: Framework Best Practices + Performance 평가

### 스킬: `react-best-practices` (React) 또는 해당 프레임워크 스킬

### 평가 카테고리 (React 기준)

| Priority | Category | 핵심 체크 |
|----------|----------|-----------|
| CRITICAL | Waterfalls | prefetch, 병렬 fetch, Suspense |
| CRITICAL | Bundle Size | lazy import, barrel export 회피, 무거운 라이브러리 |
| HIGH | Server-Side | SSR/RSC (해당 시) |
| MED-HIGH | Data Fetching | staleTime, optimistic update, 캐시 무효화 |
| MEDIUM | Re-render | React.memo, useCallback, context 분리 |
| MEDIUM | Rendering | virtualization, CSS containment |
| LOW-MED | JS Performance | debounce, event delegation |
| LOW | Advanced | ErrorBoundary, Portal, IntersectionObserver |

### 성능 실측 (보충)

반드시 프로덕션 빌드를 실행하여 번들 사이즈를 측정합니다:

```bash
# Vite
npx vite build

# Next.js
npx next build

# Webpack
npx webpack --mode production --stats
```

확인 항목:
- 500KB 초과 청크 존재 여부
- 무거운 라이브러리 (recharts, moment, lodash 전체 import 등)
- 라우트별 코드 분할 여부
- 총 번들 사이즈

---

## L5: Component Architecture 평가

### 스킬: `composition-patterns` (React) 또는 해당 프레임워크 스킬

### 평가 항목

| Category | 핵심 체크 |
|----------|-----------|
| Component Architecture | boolean prop 남용, 컴포넌트 크기(200줄 초과?), compound component, 계층 구조 |
| State Management | 서버 상태 vs 클라이언트 상태 분리, URL 상태, props drilling |
| Implementation Patterns | custom hooks 추출, 재사용성, render props/HOC 적절성 |
| Framework-Specific APIs | React 19 APIs, Vue 3 Composition API 등 최신 API 활용도 |

### God Component 탐지

200줄 이상의 컴포넌트를 찾아 분리 필요성을 평가합니다:

```bash
# 200줄 이상 컴포넌트 찾기
find src -name "*.tsx" -exec awk 'END{if(NR>200) print NR, FILENAME}' {} \;
```

---

## L6: Code Quality + Security + DX 평가

### 코드 품질

| 항목 | 체크 방법 |
|------|-----------|
| TypeScript strict | tsconfig.json → strict: true |
| any 사용 | grep "any" — 0건이 이상적 |
| @ts-ignore | grep "@ts-ignore\|@ts-expect-error" |
| as unknown as | 타입 캐스팅 남용 여부 |
| Error Handling | ErrorBoundary 적용, 글로벌 에러 핸들러, 빈 catch 블록 |
| 코드 중복 | 동일 상수/유틸 중복 정의 |

### 보안

| 항목 | 체크 방법 |
|------|-----------|
| XSS | dangerouslySetInnerHTML, innerHTML 사용처 |
| 토큰 저장 | localStorage vs httpOnly cookie |
| 의존성 취약점 | `npm audit` 또는 `yarn audit` 실행 |
| CSP | Content-Security-Policy 헤더 설정 여부 |
| OWASP Top 10 | A01~A10 매핑 |
| 민감 정보 노출 | API Key, 비밀번호 마스킹 여부 |

### 개발자 경험 (DX)

| 항목 | 체크 방법 |
|------|-----------|
| ESLint 설정 | 규칙 수준, jsx-a11y 플러그인 |
| Prettier | 설정 존재 여부 |
| 테스트 | unit/e2e/storybook 수량 및 커버리지 |
| CI/CD | 파이프라인 존재 여부 |
| pre-commit | husky/lint-staged |
| 빌드 상태 | tsc 빌드 에러 0건 여부 |
| 문서화 | JSDoc, README, Storybook |

---

## 산출물 구조

평가 완료 후 다음 파일들을 생성합니다:

```
{project}/analysis/
├── README.md                              ← 이 가이드 (평가 개요 + 종합 결과)
├── 01-ux-heuristics-audit.md              ← L1 결과
├── 02-web-guidelines-audit.md             ← L2 결과
├── 03-wcag-accessibility-audit.md         ← L3 결과
├── 04-framework-best-practices-audit.md   ← L4 결과 + 성능 실측
├── 05-component-architecture-audit.md     ← L5 결과
└── 06-code-quality-security-dx-audit.md   ← L6 결과
```

---

## 종합 등급 기준

| 등급 | 설명 | 기준 |
|------|------|------|
| **A** | 프로덕션 우수 | L1 8+, L2 위반 <20, L3 Pass 80%+, L4~L6 대부분 준수 |
| **B** | 프로덕션 적합 | L1 7+, L2 위반 <40, L3 Pass 60%+, L4~L6 주요 항목 준수 |
| **C** | 개선 필요 | L1 6+, L2 위반 <70, L3 Pass 40%+, L4~L6 일부 미흡 |
| **D** | 상당한 개선 필요 | L1 5+, L2 위반 70+, L3 Pass <40%, L4~L6 다수 미흡 |
| **F** | 재설계 권고 | L1 <5, 다수 Critical Failure |

### 종합 결과 템플릿

README.md 하단에 다음 형식으로 결과를 기록합니다:

```markdown
## 평가 결과

| Layer | 평가 | 점수/결과 |
|-------|------|-----------|
| L1 UX Heuristics | Nielsen 10 + Krug 4 | _/10 |
| L2 Web UI Guidelines | 코드 레벨 위반 | _건 |
| L3 WCAG 2.2 | 접근성 준수율 | _% Pass |
| L4 Framework Best Practices | 성능 + 패턴 | _/10 |
| L5 Component Architecture | 설계 패턴 | _/10 |
| L6 Code Quality + Security + DX | 품질/보안/DX | _/10 |

**종합 등급: _**

### Top 10 개선 우선순위

| # | 이슈 | Layer | Impact | 난이도 |
|---|------|-------|--------|--------|
| 1 | ... | L_ | HIGH/MED/LOW | HIGH/MED/LOW |
```

---

## 다른 프로젝트에 적용하는 방법

### 1. 파일 복사

이 파일(`GUIDE.md`)을 대상 프로젝트의 `analysis/` 폴더에 복사합니다:

```bash
mkdir -p <target-project>/analysis
cp GUIDE.md <target-project>/analysis/GUIDE.md
```

### 2. 에이전트에게 요청

```
analysis/GUIDE.md를 읽고, 6-Layer 프론트엔드 품질 평가를 실행해주세요.
각 Layer별 결과를 개별 문서로 작성하고, 종합 결과를 analysis/README.md에 기록해주세요.
```

또는 특정 Layer만 실행:

```
analysis/GUIDE.md를 읽고 L1(UX Heuristics) 평가만 실행해주세요.
```

### 3. 산출물

에이전트가 평가를 완료하면 다음 파일들이 생성됩니다:

```
analysis/
├── GUIDE.md                               ← 이 가이드 (변경 없음)
├── README.md                              ← 프로젝트별 종합 결과 (에이전트가 생성)
├── 01-ux-heuristics-audit.md              ← L1
├── 02-web-guidelines-audit.md             ← L2
├── 03-wcag-accessibility-audit.md         ← L3
├── 04-framework-best-practices-audit.md   ← L4
├── 05-component-architecture-audit.md     ← L5
└── 06-code-quality-security-dx-audit.md   ← L6
```

---

## 참고 자료

- [Nielsen's 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) — Nielsen Norman Group
- [Don't Make Me Think](https://www.amazon.com/Dont-Make-Think-Revisited-Usability/dp/0321965515) — Steve Krug
- [WCAG 2.2 Guidelines](https://www.w3.org/TR/WCAG22/) — W3C
- [Web Interface Guidelines](https://www.ui-skills.com/skills/web-design-guidelines) — Vercel
- [React Composition Patterns](https://www.ui-skills.com/skills/baseline-ui) — ui-skills.com
