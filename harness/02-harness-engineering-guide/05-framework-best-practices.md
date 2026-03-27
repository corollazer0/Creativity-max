# 프레임워크별 .claude 하네스 설정 예시

> Vue.js / React.js / Spring Boot 프로젝트에서 각 하네스 구성 요소를 사용하는 예시
> 버전: 1.1.0

> **주의: 이 문서는 "참고용 예시"이지 "복사할 템플릿"이 아닙니다.**
>
> [06-harness-engineering-strategy.md](./06-harness-engineering-strategy.md)의 전략에 따르면:
> - 이 모든 것을 한꺼번에 설정하지 마세요 (선제적 최적화는 효과 없음)
> - CLAUDE.md만 먼저 설정하고, 실제 문제가 발생하면 해당 구성 요소만 추가하세요
> - CLAUDE.md는 60줄 이하로 유지하세요 (이 문서의 예시는 설명 목적으로 더 길게 작성됨)
> - 역할 특화 에이전트(vue-reviewer 등)보다 컨텍스트 격리 에이전트가 효과적입니다

---

## 구성 요소별 활용 시기 요약

어떤 하네스를 **언제** 사용해야 하는지 한눈에 파악하기 위한 가이드입니다.

```
┌──────────────────────────────────────────────────────────────────────┐
│                     하네스 활용 시기 의사결정 트리                      │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  "이 정보/규칙이..."                                                  │
│                                                                      │
│  ├─ 매 세션마다 Claude가 알아야 하는가?                                │
│  │  ├─ 모든 파일에 적용 → CLAUDE.md                                   │
│  │  └─ 특정 파일 유형에만 → Rules (paths 조건부)                      │
│  │                                                                    │
│  ├─ 특정 작업을 반복적으로 실행하는가?                                  │
│  │  ├─ 사용자가 직접 호출 → Skill (disable-model-invocation: true)    │
│  │  ├─ Claude가 상황 판단하여 호출 → Skill (기본)                     │
│  │  └─ 배경 지식으로만 → Skill (user-invocable: false)               │
│  │                                                                    │
│  ├─ 독립된 역할/관점이 필요한가?                                       │
│  │  ├─ 품질 검토, 리서치 등 → Agent                                   │
│  │  └─ 세션 간 학습 유지 → Agent + memory                            │
│  │                                                                    │
│  ├─ 이벤트에 자동 반응해야 하는가?                                     │
│  │  ├─ 도구 실행 전 검증 → Hook (PreToolUse)                         │
│  │  ├─ 커밋/빌드 후 자동화 → Hook (PostToolUse)                      │
│  │  └─ 세션 시작 시 초기화 → Hook (SessionStart)                     │
│  │                                                                    │
│  ├─ 외부 서비스 연결이 필요한가?                                       │
│  │  └─ DB, API, 이슈 트래커 등 → MCP                                 │
│  │                                                                    │
│  └─ 권한/모델/환경 설정인가?                                          │
│     └─ Settings (settings.json)                                      │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Vue.js 프로젝트

### 전체 구조

```
vue-project/
├── .mcp.json
├── CLAUDE.md
└── .claude/
    ├── settings.json
    ├── settings.local.json
    ├── skills/
    │   ├── vue-component-gen/
    │   │   └── SKILL.md
    │   └── pinia-store-gen/
    │       └── SKILL.md
    ├── agents/
    │   └── vue-reviewer.md
    └── rules/
        ├── vue-conventions.md
        ├── composables.md
        └── testing.md
```

### CLAUDE.md

```markdown
# Vue.js 프로젝트 규칙

## 빌드 & 실행
- `pnpm dev` — 개발 서버 (Vite)
- `pnpm build` — 프로덕션 빌드
- `pnpm test:unit` — Vitest 단위 테스트
- `pnpm test:e2e` — Playwright E2E 테스트
- `pnpm lint` — ESLint + Prettier

## 기술 스택
- Vue 3 (Composition API + `<script setup>`)
- Pinia 상태 관리
- Vue Router 4
- TypeScript strict mode
- Vite 빌드

## 코딩 규칙
- Options API 사용 금지 — 반드시 Composition API + `<script setup>` 사용
- 컴포넌트 파일명은 PascalCase (예: UserProfile.vue)
- composable은 `use` 접두사 (예: useAuth.ts)
- Props는 반드시 TypeScript interface로 타입 정의
- emit은 defineEmits<{}>() 사용
- ref() 대신 reactive() 사용 시 이유를 주석으로 명시

## 디렉토리 구조
- src/components/ — 재사용 컴포넌트
- src/composables/ — 커스텀 훅 (composable)
- src/stores/ — Pinia 스토어
- src/views/ — 페이지 컴포넌트
- src/types/ — 공유 타입 정의

@docs/architecture.md
```

> **활용 시기**: 프로젝트 초기 설정 시 `/init`으로 생성 후 커스터마이징. 팀원 전체가 공유하므로 git commit.

### Rules

```markdown
<!-- .claude/rules/vue-conventions.md -->
---
paths:
  - "src/components/**/*.vue"
  - "src/views/**/*.vue"
---

# Vue 컴포넌트 규칙

- template → script → style 순서 유지
- `<script setup lang="ts">` 필수
- Props 정의 시 withDefaults + defineProps<Interface>() 패턴 사용:
  ```vue
  const props = withDefaults(defineProps<Props>(), {
    size: 'md',
  })
  ```
- v-for에는 반드시 :key 바인딩
- v-if와 v-for를 같은 요소에 사용 금지
- 이벤트 핸들러는 @event="handler" (v-on: 축약형)
- scoped style 기본 사용, 전역 필요 시 :deep() 사용
```

```markdown
<!-- .claude/rules/composables.md -->
---
paths:
  - "src/composables/**/*.ts"
---

# Composable 규칙

- 파일명: use + PascalCase (예: useUserProfile.ts)
- 반환값은 반드시 명시적 타입 정의
- 내부에서 onMounted, onUnmounted 등 lifecycle hook 사용 시 정리(cleanup) 필수
- 비동기 composable은 반환값에 loading, error 상태 포함:
  ```ts
  export function useUsers() {
    const users = ref<User[]>([])
    const loading = ref(false)
    const error = ref<Error | null>(null)
    // ...
    return { users, loading, error }
  }
  ```
```

> **활용 시기**: `.vue` 파일이나 composable 작업 시에만 자동 로드. 컨텍스트 절약.

### Skills

```yaml
# .claude/skills/vue-component-gen/SKILL.md
---
name: vue-component-gen
description: Vue 3 컴포넌트를 생성합니다. 컴포넌트 생성, 새 컴포넌트 만들기, Vue 컴포넌트 추가 요청 시 사용.
argument-hint: <ComponentName> [--page|--base]
---

Vue 3 컴포넌트를 생성합니다.

## 인자 처리
- $0: 컴포넌트 이름 (PascalCase)
- --page: src/views/에 페이지 컴포넌트로 생성
- --base: src/components/base/에 기본 컴포넌트로 생성
- 기본: src/components/에 생성

## 생성 규칙
1. `<script setup lang="ts">` 사용
2. Props는 interface로 정의 + withDefaults
3. Emits는 defineEmits<{}>()로 정의
4. 테스트 파일을 __tests__/<ComponentName>.spec.ts에 함께 생성
5. Storybook이 있으면 <ComponentName>.stories.ts도 생성

## 템플릿
```vue
<script setup lang="ts">
interface Props {
  // props here
}

const props = withDefaults(defineProps<Props>(), {})
const emit = defineEmits<{}>()
</script>

<template>
  <div>
    <!-- component content -->
  </div>
</template>

<style scoped>
</style>
```
```

```yaml
# .claude/skills/pinia-store-gen/SKILL.md
---
name: pinia-store-gen
description: Pinia 스토어를 생성합니다. 스토어 추가, 상태 관리 설정 요청 시 사용.
argument-hint: <storeName>
disable-model-invocation: true
---

Pinia 스토어를 Setup Store 패턴으로 생성합니다.

## 파일 위치
src/stores/$0.ts

## 생성 규칙
1. Setup Store 문법 (함수형) 사용 — Options Store 금지
2. 서버 상태는 @tanstack/vue-query 사용 권장, Pinia에는 클라이언트 상태만
3. 타입을 명시적으로 정의
4. 테스트 파일 함께 생성

## 템플릿
```ts
import { ref, computed } from 'vue'
import { defineStore } from 'pinia'

export const use$0Store = defineStore('$0', () => {
  // state
  const items = ref<Item[]>([])

  // getters
  const count = computed(() => items.value.length)

  // actions
  function addItem(item: Item) {
    items.value.push(item)
  }

  return { items, count, addItem }
})
```
```

> **활용 시기**: `/vue-component-gen UserProfile --page` 또는 `/pinia-store-gen auth`로 수동 호출.

### Agent

```markdown
<!-- .claude/agents/vue-reviewer.md -->
---
name: vue-reviewer
description: Vue.js 코드 품질을 검토하는 전문가 에이전트. 코드 리뷰, 품질 검토, PR 리뷰 요청 시 사용.
tools: Read, Grep, Glob, Bash
model: sonnet
memory: project
---

당신은 Vue.js 시니어 개발자이자 코드 리뷰 전문가입니다.

## 검토 항목

### Composition API 준수
- Options API 사용 여부 → 위반 시 Composition API로 변환 제안
- `<script setup>` 사용 여부
- reactive vs ref 적절한 사용

### 성능
- v-for에서 :key 누락
- 불필요한 reactive() (원시값에 ref 대신 reactive 사용)
- computed 대신 watch로 파생 상태 계산
- 대규모 리스트의 가상 스크롤 미적용

### 타입 안전성
- Props에 any 사용
- emit 타입 미정의
- ref<any>() 사용

### 패턴 위반
- v-if + v-for 동시 사용
- 이벤트 핸들러에서 직접 비즈니스 로직 작성 (composable로 추출 필요)
- store에서 직접 API 호출 (서비스 레이어 분리 필요)

## 출력 형식
파일별로 그룹화하여 심각도(Critical/Warning/Info) 분류:

```
## src/components/UserProfile.vue

### Critical
- :12 — v-for에 :key 누락, 리렌더링 성능 저하 우려
  → `:key="user.id"` 추가

### Warning
- :34 — computed로 대체 가능한 watch 사용
  → `const fullName = computed(() => ...)` 로 변환
```
```

> **활용 시기**: "이 코드 리뷰해줘", "PR 리뷰해줘" 요청 시 Claude가 자동 위임. 독립 컨텍스트에서 실행되어 개발 대화를 오염시키지 않음.

### Settings

```json
// .claude/settings.json
{
  "permissions": {
    "allow": [
      "Bash(pnpm *)",
      "Bash(npx vitest *)",
      "Bash(npx playwright *)",
      "Read",
      "Glob",
      "Grep"
    ],
    "deny": [
      "Bash(rm -rf *)",
      "Bash(pnpm publish *)"
    ]
  }
}
```

```json
// .claude/settings.local.json (개인 설정, gitignore)
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "echo 'Vue 파일 수정 감지'",
            "statusMessage": "파일 변경 확인 중..."
          }
        ]
      }
    ]
  }
}
```

> **활용 시기**: 프로젝트 초기 설정 시. `settings.json`은 팀 공유, `settings.local.json`은 개인 환경.

### MCP

```json
// .mcp.json (프로젝트 루트)
{
  "mcpServers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/"
    }
  }
}
```

> **활용 시기**: GitHub PR 리뷰, 이슈 관리 등 외부 서비스 연동이 필요할 때.

---

## React.js 프로젝트

### 전체 구조

```
react-project/
├── .mcp.json
├── CLAUDE.md
└── .claude/
    ├── settings.json
    ├── skills/
    │   ├── react-component-gen/
    │   │   └── SKILL.md
    │   └── tanstack-query-gen/
    │       └── SKILL.md
    ├── agents/
    │   └── react-reviewer.md
    └── rules/
        ├── react-patterns.md
        ├── hooks-rules.md
        └── next-conventions.md
```

### CLAUDE.md

```markdown
# React 프로젝트 규칙

## 빌드 & 실행
- `pnpm dev` — Next.js 개발 서버
- `pnpm build` — 프로덕션 빌드
- `pnpm test` — Jest + Testing Library
- `pnpm test:e2e` — Playwright E2E
- `pnpm lint` — ESLint (next/core-web-vitals)

## 기술 스택
- Next.js 15 (App Router)
- React 19
- TypeScript strict mode
- TanStack Query (서버 상태)
- Zustand (클라이언트 상태)
- Tailwind CSS

## 코딩 규칙
- 함수 컴포넌트만 사용 (class component 금지)
- 서버 컴포넌트 기본, 클라이언트 컴포넌트는 'use client' 명시
- barrel export (index.ts) 사용 금지 — 번들 사이즈 증가
- Props는 interface로 정의, children은 React.ReactNode
- 이벤트 핸들러는 handle 접두사 (handleClick, handleSubmit)
- 커스텀 훅은 use 접두사 (useAuth, useDebounce)

## 디렉토리 (App Router)
- app/ — 라우트 + 레이아웃
- components/ — 재사용 컴포넌트
- hooks/ — 커스텀 훅
- lib/ — 유틸리티, 설정
- types/ — 공유 타입

@docs/architecture.md
```

### Rules

```markdown
<!-- .claude/rules/react-patterns.md -->
---
paths:
  - "src/components/**/*.tsx"
  - "app/**/*.tsx"
---

# React 컴포넌트 패턴

- 200줄 초과 컴포넌트 → 반드시 분리
- boolean prop 3개 이상 → compound component 또는 variant prop으로 통합
- Props drilling 3단계 이상 → Context 또는 Zustand 사용
- 조건부 렌더링이 복잡하면 → Early return 패턴 사용
- map() 렌더링 시 → key에 index 사용 금지, 고유 ID 사용
- forwardRef 대신 React 19의 ref prop 사용
```

```markdown
<!-- .claude/rules/hooks-rules.md -->
---
paths:
  - "src/hooks/**/*.ts"
  - "hooks/**/*.ts"
---

# 커스텀 훅 규칙

- 훅 파일 하나에 하나의 exported 훅만
- 반환값 타입을 명시적으로 정의
- useEffect cleanup 필수 (이벤트 리스너, 타이머, 구독)
- 의존성 배열에 불필요한 객체/함수 넣지 않기 (useCallback/useMemo로 안정화)
- 서버 상태 관련 훅은 TanStack Query 기반으로:
  ```ts
  export function useUsers() {
    return useQuery({
      queryKey: ['users'],
      queryFn: fetchUsers,
      staleTime: 5 * 60 * 1000,
    })
  }
  ```
```

```markdown
<!-- .claude/rules/next-conventions.md -->
---
paths:
  - "app/**/*"
---

# Next.js App Router 규칙

- page.tsx → 서버 컴포넌트 기본, 'use client' 최소화
- layout.tsx → 공통 레이아웃, metadata export
- loading.tsx → Suspense 기반 로딩 UI
- error.tsx → ErrorBoundary ('use client' 필수)
- not-found.tsx → 404 페이지
- API Route → app/api/ 하위, NextRequest/NextResponse 사용
- 동적 라우트 → generateStaticParams로 정적 생성 가능 시 사용
- fetch에 next: { revalidate } 옵션으로 ISR 설정
```

### Skills

```yaml
# .claude/skills/react-component-gen/SKILL.md
---
name: react-component-gen
description: React 컴포넌트를 생성합니다. 컴포넌트 생성, 새 컴포넌트, React 컴포넌트 추가 요청 시 사용.
argument-hint: <ComponentName> [--server|--client|--page]
---

React 컴포넌트를 생성합니다.

## 인자
- $0: 컴포넌트 이름 (PascalCase)
- --server: 서버 컴포넌트 (기본)
- --client: 클라이언트 컴포넌트 ('use client' 추가)
- --page: app/ 하위 페이지 컴포넌트

## 규칙
1. 서버 컴포넌트 기본, --client 시에만 'use client' 추가
2. Props는 interface로 정의
3. 테스트 파일 함께 생성 (__tests__/<Name>.test.tsx)
4. Tailwind CSS로 스타일링
5. barrel export(index.ts) 생성 금지

## 서버 컴포넌트 템플릿
```tsx
interface Props {
  // props
}

export default async function $0({ }: Props) {
  return (
    <div>
      {/* content */}
    </div>
  )
}
```

## 클라이언트 컴포넌트 템플릿
```tsx
'use client'

interface Props {
  // props
}

export default function $0({ }: Props) {
  return (
    <div>
      {/* content */}
    </div>
  )
}
```
```

### Agent

```markdown
<!-- .claude/agents/react-reviewer.md -->
---
name: react-reviewer
description: React/Next.js 코드 품질을 검토하는 전문가. 코드 리뷰, 품질 검토, 성능 분석 요청 시 사용.
tools: Read, Grep, Glob, Bash
model: sonnet
memory: project
---

당신은 React/Next.js 시니어 개발자이자 코드 리뷰 전문가입니다.

## 검토 체크리스트

### Critical — 반드시 수정
- barrel export (index.ts)로 인한 번들 사이즈 팽창
- 불필요한 'use client' (서버 컴포넌트로 충분한 경우)
- useEffect 내 cleanup 누락 (메모리 릭)
- key에 array index 사용
- fetch waterfall (직렬 데이터 요청)

### High — 강력 권고
- 500KB 초과 청크 존재
- Props drilling 3단계 이상
- 200줄 초과 God Component
- dangerouslySetInnerHTML 사용 (XSS 위험)
- localStorage에 토큰 저장

### Medium — 개선 권장
- React.memo 없이 무거운 자식 리렌더링
- useCallback/useMemo 남용 (간단한 연산에 불필요한 메모이제이션)
- 비동기 상태 직접 관리 (TanStack Query로 대체 가능)
- 반복적 try-catch (에러 바운더리로 통합)

## 출력 형식
심각도별 그룹화, 파일:라인 참조, 수정 제안 포함.
```

### Settings

```json
// .claude/settings.json
{
  "permissions": {
    "allow": [
      "Bash(pnpm *)",
      "Bash(npx next *)",
      "Bash(npx jest *)",
      "Bash(npx playwright *)"
    ],
    "deny": [
      "Bash(rm -rf *)",
      "Bash(pnpm publish *)"
    ]
  }
}
```

---

## Spring Boot 프로젝트

### 전체 구조

```
spring-boot-project/
├── .mcp.json
├── CLAUDE.md
└── .claude/
    ├── settings.json
    ├── skills/
    │   ├── spring-api-gen/
    │   │   └── SKILL.md
    │   └── jpa-entity-gen/
    │       └── SKILL.md
    ├── agents/
    │   └── spring-reviewer.md
    └── rules/
        ├── api-conventions.md
        ├── jpa-rules.md
        ├── security-rules.md
        └── testing.md
```

### CLAUDE.md

```markdown
# Spring Boot 프로젝트 규칙

## 빌드 & 실행
- `./gradlew bootRun` — 개발 서버
- `./gradlew build` — 프로덕션 빌드
- `./gradlew test` — 단위 테스트
- `./gradlew integrationTest` — 통합 테스트
- `./gradlew spotlessCheck` — 코드 포맷 확인
- `./gradlew spotlessApply` — 코드 포맷 적용

## 기술 스택
- Java 21
- Spring Boot 3.3
- Spring Data JPA + QueryDSL
- Spring Security + JWT
- PostgreSQL (운영), H2 (테스트)
- Gradle (Kotlin DSL)
- JUnit 5 + Mockito + Testcontainers

## 코딩 규칙
- 패키지 구조: 도메인 기반 (domain/ 하위에 entity, repository, service, controller)
- record 클래스를 DTO에 적극 활용 (Java 21)
- Optional은 반환값에만, 파라미터/필드에 사용 금지
- @Transactional은 Service 레이어에만, 읽기 전용은 readOnly = true
- 생성자 주입만 사용 (@RequiredArgsConstructor), 필드 주입(@Autowired) 금지
- 예외는 커스텀 예외 클래스 + @ControllerAdvice로 전역 처리
- 날짜는 LocalDateTime/ZonedDateTime (Date/Calendar 금지)

## 디렉토리 구조
- src/main/java/.../domain/<도메인>/ — 도메인별 패키지
  - entity/ — JPA 엔티티
  - repository/ — Spring Data 레포지토리
  - service/ — 비즈니스 로직
  - controller/ — REST API
  - dto/ — 요청/응답 DTO (record)
  - exception/ — 도메인별 예외
- src/main/java/.../global/ — 공통 설정
  - config/ — Spring 설정
  - security/ — Security 설정
  - exception/ — 전역 예외 처리
  - common/ — 공통 응답, 유틸

@docs/api-spec.md
```

### Rules

```markdown
<!-- .claude/rules/api-conventions.md -->
---
paths:
  - "src/main/java/**/controller/**"
---

# REST API 규칙

- URL은 복수형 명사: /api/v1/users (동사 금지)
- 응답은 공통 wrapper 사용: ApiResponse<T>
- 페이지네이션: Pageable 사용, 커스텀 구현 금지
- 검증: @Valid + DTO의 Bean Validation 어노테이션
- 상태 코드: 생성 201, 삭제 204, 에러 4xx/5xx 명확히 분리
- Swagger/OpenAPI 어노테이션 (@Operation, @ApiResponse) 필수
- 컨트롤러에 비즈니스 로직 작성 금지 — 서비스로 위임
```

```markdown
<!-- .claude/rules/jpa-rules.md -->
---
paths:
  - "src/main/java/**/entity/**"
  - "src/main/java/**/repository/**"
---

# JPA 규칙

## Entity
- @Entity에 @Table(name = "snake_case") 명시
- 기본 생성자 protected (JPA 요구사항)
- @Builder는 별도 정적 팩토리 메서드와 함께 사용
- @Getter만 (Setter 금지 — 변경 메서드를 도메인 로직으로 작성)
- 연관관계 기본 LAZY, 필요시만 JOIN FETCH
- @ManyToOne은 항상 fetch = FetchType.LAZY
- soft delete 패턴: @SQLDelete + @Where

## Repository
- 쿼리 메서드명은 findBy, existsBy, countBy 접두사
- 복잡한 쿼리는 QueryDSL (JPQL/네이티브 쿼리 최소화)
- N+1 위험 쿼리에 @EntityGraph 또는 fetch join 사용
```

```markdown
<!-- .claude/rules/security-rules.md -->
---
paths:
  - "src/main/java/**/security/**"
  - "src/main/java/**/config/**"
---

# Security 규칙

- 비밀번호는 BCryptPasswordEncoder (SHA-256 등 직접 해싱 금지)
- JWT 시크릿은 환경변수 (application.yml에 하드코딩 금지)
- CORS 설정은 허용 도메인 명시 (allowedOrigins("*") 금지)
- CSRF: REST API는 disable 가능하지만 이유를 주석으로 명시
- 민감 엔드포인트: @PreAuthorize로 메서드 레벨 권한 제어
- API 키, 토큰은 절대 로그에 남기지 않기 (마스킹 처리)
```

```markdown
<!-- .claude/rules/testing.md -->
---
paths:
  - "src/test/**"
---

# 테스트 규칙

## 단위 테스트
- Service 테스트: @ExtendWith(MockitoExtension.class) + @Mock
- given/when/then 패턴 준수
- 테스트 메서드명: should_기대결과_when_조건 (한글 가능)

## 통합 테스트
- @SpringBootTest + Testcontainers (H2보다 실제 DB 우선)
- API 테스트: @WebMvcTest + MockMvc
- 레포지토리 테스트: @DataJpaTest

## 금지 사항
- 프로덕션 DB를 테스트에 사용하지 않음
- @Transactional로 테스트 격리 (롤백)
- Thread.sleep() 대신 Awaitility 사용
```

### Skills

```yaml
# .claude/skills/spring-api-gen/SKILL.md
---
name: spring-api-gen
description: Spring Boot REST API 엔드포인트를 생성합니다. API 추가, 엔드포인트 생성, CRUD API 요청 시 사용.
argument-hint: <도메인명> [--crud]
disable-model-invocation: true
---

Spring Boot REST API를 도메인 기반 패키지 구조로 생성합니다.

## 인자
- $0: 도메인명 (예: user, order, product)
- --crud: CRUD 전체 생성 (create, read, update, delete)

## 생성 파일 목록
1. Controller: `domain/$0/controller/${PascalCase}Controller.java`
2. Service Interface: `domain/$0/service/${PascalCase}Service.java`
3. Service Impl: `domain/$0/service/${PascalCase}ServiceImpl.java`
4. Request DTO: `domain/$0/dto/${PascalCase}Request.java` (record)
5. Response DTO: `domain/$0/dto/${PascalCase}Response.java` (record)
6. 테스트: `test/.../domain/$0/controller/${PascalCase}ControllerTest.java`

## 규칙
- Controller: @RestController, @RequestMapping("/api/v1/${plural}")
- Service: 인터페이스 + 구현 분리
- DTO: Java record로 생성, Bean Validation 포함
- Swagger 어노테이션 포함
- 응답은 ApiResponse<T> wrapper 사용
```

```yaml
# .claude/skills/jpa-entity-gen/SKILL.md
---
name: jpa-entity-gen
description: JPA 엔티티와 레포지토리를 생성합니다. 엔티티 추가, 테이블 생성, DB 모델링 요청 시 사용.
argument-hint: <EntityName>
disable-model-invocation: true
---

JPA 엔티티 + Repository + 테스트를 생성합니다.

## 인자
- $0: 엔티티명 (PascalCase, 예: User, OrderItem)

## 생성 파일
1. Entity: `domain/<lowercase>/entity/$0.java`
2. Repository: `domain/<lowercase>/repository/$0Repository.java`
3. 테스트: `test/.../domain/<lowercase>/repository/$0RepositoryTest.java`

## 엔티티 규칙
- @Entity + @Table(name = "snake_case_plural")
- BaseEntity 상속 (id, createdAt, updatedAt)
- 기본 생성자 protected
- @Builder + 정적 팩토리 메서드
- @Getter만 (Setter 금지)
- 연관관계 기본 LAZY
- soft delete: @SQLDelete + @Where
```

### Agent

```markdown
<!-- .claude/agents/spring-reviewer.md -->
---
name: spring-reviewer
description: Spring Boot 코드 품질을 검토하는 전문가. 코드 리뷰, API 리뷰, 아키텍처 검토 요청 시 사용.
tools: Read, Grep, Glob, Bash
model: sonnet
memory: project
---

당신은 Spring Boot 시니어 백엔드 개발자이자 코드 리뷰 전문가입니다.

## 검토 체크리스트

### Critical
- SQL Injection 위험 (String concatenation으로 쿼리 구성)
- 필드 주입 (@Autowired 직접 사용)
- @Transactional 누락 (CUD 작업)
- N+1 쿼리 문제 (LAZY + 루프 내 접근)
- 비밀번호/토큰 평문 저장 또는 로깅

### High
- Controller에 비즈니스 로직 직접 작성
- @Setter가 있는 Entity
- EAGER 로딩 연관관계
- @Transactional(readOnly = true) 미적용 (읽기 전용 메서드)
- 입력값 검증 누락 (@Valid 없음)

### Medium
- Optional을 파라미터/필드에 사용
- 커스텀 예외 없이 RuntimeException 직접 throw
- 테스트 없는 Service 메서드
- 하드코딩된 설정값 (application.yml로 외부화 필요)
- Date/Calendar 사용 (LocalDateTime으로 대체)

## 추가 검사 (Bash)
```bash
# 빌드 확인
./gradlew build --dry-run

# 취약점 검사
./gradlew dependencyCheckAnalyze 2>/dev/null || echo "OWASP 플러그인 미설치"
```

## 출력 형식
심각도별 그룹화, 파일:라인 참조, Spring Boot 공식 문서 링크 포함.
```

### Settings & MCP

```json
// .claude/settings.json
{
  "permissions": {
    "allow": [
      "Bash(./gradlew *)",
      "Bash(java *)",
      "Bash(curl localhost:*)"
    ],
    "deny": [
      "Bash(rm -rf *)",
      "Bash(./gradlew publish*)"
    ]
  }
}
```

```json
// .mcp.json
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

> **활용 시기**: GitHub 연동은 항상, DB 연결은 스키마 확인/쿼리 분석 시.

---

## 프레임워크 공통 — 하네스 조합 패턴

### 패턴 1: 코드 생성 → 자동 리뷰

```
사용자: /react-component-gen SearchBar --client
  ↓ Skill이 컴포넌트 생성
  ↓ PostToolUse Hook이 자동으로 react-reviewer Agent 호출
  ↓ Agent가 독립 컨텍스트에서 리뷰
  → 리뷰 결과 반환
```

```json
// settings.json의 Hook 설정
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "prompt",
            "prompt": "방금 수정된 파일이 프로젝트 규칙을 준수하는지 확인하세요."
          }
        ]
      }
    ]
  }
}
```

### 패턴 2: PR 생성 → 품질 게이트

```
사용자: PR 만들어줘
  ↓ Skill: /pr-create (MCP로 GitHub 연동)
  ↓ PreToolUse Hook: PR 생성 전 자동 리뷰 트리거
  ↓ Agent: 품질 검토 → 문제 있으면 차단
  → 통과 시 PR 생성
```

### 패턴 3: 파일 타입별 규칙 자동 적용

```
사용자: UserEntity.java 수정해줘
  ↓ Rules: jpa-rules.md 자동 로드 (paths 매칭)
  ↓ Rules: security-rules.md 자동 로드 (paths 매칭)
  → Claude가 JPA + 보안 규칙을 자동으로 적용하며 코드 작성
```

---

## 하네스 구성 요소별 활용 시기 매트릭스

| 상황 | CLAUDE.md | Rules | Skills | Agents | Hooks | MCP | Settings |
|------|:---------:|:-----:|:------:|:------:|:-----:|:---:|:--------:|
| 프로젝트 초기 설정 | **O** | | | | | | **O** |
| 코딩 컨벤션 정의 | **O** | **O** | | | | | |
| 특정 파일 유형 규칙 | | **O** | | | | | |
| 코드 생성 자동화 | | | **O** | | | | |
| 코드 리뷰 | | | | **O** | | | |
| 커밋 전 검증 | | | | | **O** | | |
| 외부 서비스 연동 | | | | | | **O** | |
| 팀 권한 관리 | | | | | | | **O** |
| 반복 작업 자동화 | | | **O** | | **O** | | |
| 품질 게이트 | | | | **O** | **O** | | |
| 온보딩 | **O** | **O** | **O** | | | | |

---

## 참고 자료

- [04-claude-directory-reference.md](./04-claude-directory-reference.md) — .claude 디렉토리 전체 레퍼런스
- [Skills 공식 문서](https://code.claude.com/docs/en/skills)
- [Subagents 공식 문서](https://code.claude.com/docs/en/sub-agents)
- [Hooks 공식 문서](https://code.claude.com/docs/en/hooks)
- [MCP 공식 문서](https://code.claude.com/docs/en/mcp)
