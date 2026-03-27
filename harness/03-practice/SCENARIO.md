# 하네스 엔지니어링 실습 시나리오

> 교육 자료(02-harness-engineering-guide)를 체득하기 위한 단계별 실습 가이드
> 각 시나리오는 독립적이며, 순서대로 진행하면 자연스럽게 난이도가 올라갑니다.

---

## 실습 구조

```
시나리오 1 ~ 3: 이 프로젝트(claude-harness) 자체에 하네스 적용
시나리오 4 ~ 5: 실제 프론트엔드 프로젝트에 하네스 적용
시나리오 6:     품질 에이전트 + 스킬 구축
시나리오 7:     SI 레거시 Vue.js 대규모 프로젝트 하네스 전략
시나리오 8:     SI 레거시 Spring Boot 대규모 프로젝트 하네스 전략
```

```
난이도:  ■□□□□ → ■■□□□ → ■■■□□ → ■■■■□ → ■■■■■ → ■■■■■■
         S1       S2       S3       S4-5     S6       S7-8

학습 곡선:

  체득도
    ↑
    │                                           ◆ S7-8: SI 레거시 실전
    │                                    ◆ S6: 스킬+에이전트
    │                              ◆ S4-5: 실전 적용
    │                     ◆ S3: Agent+Hook
    │            ◆ S2: Rules+Skills
    │     ◆ S1: CLAUDE.md+Settings
    │
    └──────────────────────────────────────→ 실습 진행
```

---

## 시나리오 1: 최소 기반 구축 (CLAUDE.md + Settings)

> **학습 목표**: `/init`으로 시작하여 리파인하는 과정 체험
> **적용 대상**: 이 프로젝트 (`claude-harness`)
> **소요**: 15~20분
> **관련 문서**: 06-harness-engineering-strategy.md (Phase 1)

### 배경

당신은 `claude-harness` 프로젝트에서 하네스 엔지니어링을 학습하고 있습니다.
아직 이 프로젝트에는 `.claude/` 하위에 CLAUDE.md나 Settings가 없습니다.

### 실습 절차

```
Step 1: /init 실행
  → Claude가 프로젝트를 분석하여 CLAUDE.md 초안을 생성합니다
  → 생성된 내용을 꼼꼼히 읽어보세요

Step 2: 리파인 질문 (스스로에게)
  → "이 줄을 제거하면 Claude가 실수할까?"
  → Yes → 유지
  → No  → 삭제

Step 3: Anthropic 포함/제외 기준 대조
  → 06번 문서의 "CLAUDE.md 포함/제외 기준" 테이블과 비교
  → Claude가 추측할 수 없는 정보만 남겼는가?
  → 기본값과 다른 코드 스타일이 있는가?

Step 4: Settings 설정
  → .claude/settings.json에서 이 프로젝트에 안전하게 허용할 도구 권한 설정
  → 예: Read, Glob, Grep은 허용, Bash는 선택적
```

### 체크포인트 (자가 점검)

```
□ /init으로 초안이 생성되었는가
□ 불필요한 줄을 제거했는가 (최소 3줄 이상 삭제 예상)
□ "Claude가 추측할 수 없는 정보"만 남았는가
□ Settings에 권한이 설정되었는가
□ CLAUDE.md를 읽어본 뒤 "이 프로젝트가 뭘 하는 프로젝트인지" 파악 가능한가
```

### 기대 결과물

```
claude-harness/
├── CLAUDE.md              ← 새로 생성
└── .claude/
    └── settings.json      ← 새로 생성 또는 수정
```

---

## 시나리오 2: 반응적 확장 (Rules + Skills)

> **학습 목표**: "문제가 발생했을 때" 하네스를 추가하는 반응적 패턴 체험
> **적용 대상**: 이 프로젝트 (`claude-harness`)
> **소요**: 20~30분
> **선행 조건**: 시나리오 1 완료
> **관련 문서**: 06-harness-engineering-strategy.md (Phase 2)

### 배경

시나리오 1에서 CLAUDE.md와 Settings를 설정했습니다.
이제 실제로 Claude에게 작업을 시키면서 "문제"를 경험합니다.

### 실습 절차

```
Step 1: 의도적으로 문제 유발
  → Claude에게 교육 문서(.md) 수정을 요청해보세요
  → 예: "02-harness-engineering-guide/01번 문서에 예시를 하나 추가해줘"
  → Claude가 기존 문서의 톤, 형식, 한국어 작성 규칙을 지키는지 관찰

Step 2: 문제 식별
  → 반복적으로 발생하는 문제를 기록하세요
  → 예: "마크다운 문서에 영어 제목을 사용함"
  → 예: "기존 문서와 다른 들여쓰기 스타일 사용"

Step 3: Rule 생성으로 문제 해결
  → .claude/rules/ 하위에 해당 문제를 방지하는 규칙 파일 생성
  → paths 조건을 사용하여 특정 디렉토리에만 적용

Step 4: 재검증
  → 같은 작업을 다시 요청하여 규칙이 적용되는지 확인
  → 문제가 해결되었으면 성공
```

### 체크포인트 (자가 점검)

```
□ 실제로 문제가 발생하는 것을 관찰했는가 (선제적으로 만들지 않았는가)
□ Rule의 paths 조건이 적절한가 (너무 넓지도 좁지도 않은가)
□ Rule 추가 후 같은 문제가 재발하지 않는가
□ CLAUDE.md가 아닌 별도 Rule 파일로 분리했는가 (Progressive Disclosure)
```

### 기대 결과물

```
claude-harness/
└── .claude/
    └── rules/
        └── documentation.md   ← paths: "02-harness-engineering-guide/**"
```

---

## 시나리오 3: 구조적 분리 (Agent + Hook)

> **학습 목표**: 에이전트와 훅이 "왜 필요한지" 체감하는 시나리오
> **적용 대상**: 이 프로젝트 (`claude-harness`)
> **소요**: 30~40분
> **선행 조건**: 시나리오 2 완료
> **관련 문서**: 02-separate-agent-benefits.md, 06-strategy (Phase 3)

### 배경

교육 문서가 6개 완성되었고, Rules도 설정했습니다.
이제 문서의 **품질을 검토**하는 작업과 **새 문서를 작성**하는 작업을
동시에 진행하려 합니다.

### Part A: 에이전트 필요성 체감

```
Step 1: 메인 대화에서 품질 검토 시도
  → "02-harness-engineering-guide의 모든 문서를 읽고 일관성을 검토해줘"
  → 6개 문서를 전부 읽으면 컨텍스트가 상당히 소모됩니다

Step 2: 검토 직후 새 작업 요청
  → "새로운 실습 예제를 작성해줘"
  → Claude의 응답 품질이 이전보다 떨어지는지 관찰
  → (컨텍스트가 가득 차면 /compact가 자동 발동하거나 품질이 저하됨)

Step 3: /clear 후 에이전트로 분리
  → .claude/agents/doc-reviewer.md를 생성
  → "서브에이전트를 사용하여 문서 일관성을 검토해줘"
  → 메인 대화는 깨끗하게 유지되고, 에이전트가 요약만 반환
```

### Part B: Hook 필요성 체감

```
Step 4: 수동 검증의 반복을 관찰
  → 문서를 수정할 때마다 "맞춤법 검사해줘"를 반복 요청하는 상황 가정
  → "매번 요청하지 않아도 자동으로 실행되면 좋겠다"는 필요를 느낌

Step 5: Hook 설정
  → Claude에게 요청: "마크다운 파일 수정 후 자동으로 검증하는 hook을 만들어줘"
  → .claude/settings.json에 hook이 추가되는 것을 확인

Step 6: 동작 확인
  → 문서를 수정하고 hook이 자동 실행되는지 확인
```

### 체크포인트 (자가 점검)

```
□ 메인 대화에서 대량 읽기 후 품질 저하를 체감했는가
□ 에이전트로 분리했을 때 메인 대화가 깨끗하게 유지되는가
□ 에이전트의 tools와 model을 의도적으로 제한했는가
□ Hook이 CLAUDE.md 지시와 다르게 "강제"로 실행되는 것을 확인했는가
□ "왜 에이전트/훅이 필요한가"를 자기 말로 설명할 수 있는가
```

### 기대 결과물

```
claude-harness/
└── .claude/
    ├── agents/
    │   └── doc-reviewer.md     ← 문서 일관성 검토 에이전트
    └── settings.json           ← hook 설정 추가
```

---

## 시나리오 4: 실전 — 새 프론트엔드 프로젝트에 하네스 적용

> **학습 목표**: 06번 전략의 모범 프롬프트를 실제 프로젝트에 적용
> **적용 대상**: `target_projects/` 하위에 생성할 샘플 프로젝트
> **소요**: 40~60분
> **선행 조건**: 시나리오 1~3 완료
> **관련 문서**: 06-harness-engineering-strategy.md (전체)

### 배경

시나리오 1~3에서 이 프로젝트에 하네스를 적용하며 감을 잡았습니다.
이제 실제 프론트엔드 프로젝트(Vue 또는 React)를 생성하고,
06번 전략의 모범 프롬프트를 사용하여 처음부터 하네스를 구축합니다.

### 실습 절차

```
Step 1: 샘플 프로젝트 생성
  → target_projects/ 하위에 Vite + Vue 3 또는 React 프로젝트 생성
  → 간단한 Todo 앱 수준이면 충분

Step 2: 06번 전략의 "기본 프롬프트" 사용
  → "이 프로젝트의 하네스 엔지니어링을 시작합니다. ..."
  → Claude의 탐색 → 프로필 보고 → 설계 제안 흐름을 관찰

Step 3: Anthropic 4-Phase 워크플로우 실습
  → Plan Mode에서 탐색 + 계획
  → Normal Mode에서 구현 + 검증
  → 커밋

Step 4: 검증 우선 실습
  → "테스트를 작성하고 실행해. 실패하면 수정해"
  → Claude가 자기 검증하는 패턴을 관찰

Step 5: 반응적 확장
  → 코드를 작성하면서 실제로 발생하는 문제에 대해 Rule/Skill 추가
  → "이 실수가 다시 발생하지 않으려면?" → 하네스로 해결
```

### 체크포인트 (자가 점검)

```
□ 모범 프롬프트로 분석 → 설계 → 생성 흐름이 작동했는가
□ /init → 리파인 과정을 거쳤는가
□ Plan Mode ↔ Normal Mode 전환을 경험했는가
□ 검증 수단(테스트)을 Claude에게 제공했는가
□ 선제적이 아닌 반응적으로 하네스를 추가했는가
□ 05번 문서를 "참고"만 하고 "복사"하지 않았는가
```

### 기대 결과물

```
target_projects/
└── sample-vue-app/     (또는 sample-react-app/)
    ├── CLAUDE.md
    ├── .claude/
    │   ├── settings.json
    │   ├── rules/          ← 문제 발생 시에만 추가
    │   └── skills/         ← 반복 패턴 발견 시에만 추가
    ├── src/
    ├── tests/
    └── package.json
```

---

## 시나리오 5: 실전 — 기존 프로젝트 마이그레이션

> **학습 목표**: 이미 코드가 있는 프로젝트에 하네스를 도입하는 패턴
> **적용 대상**: 본인의 실제 프로젝트 (또는 오픈소스 클론)
> **소요**: 30~50분
> **선행 조건**: 시나리오 4 완료
> **관련 문서**: 06-strategy의 "기존 프로젝트 마이그레이션 프롬프트"

### 배경

시나리오 4에서는 새 프로젝트에 처음부터 하네스를 설정했습니다.
하지만 실무에서는 이미 진행 중인 프로젝트에 하네스를 도입하는 경우가 더 많습니다.

### 실습 절차

```
Step 1: 대상 선정
  → 본인의 실제 프로젝트 또는 GitHub에서 클론한 프로젝트
  → 이미 코드가 있고, CI/CD가 설정되어 있으면 이상적

Step 2: 마이그레이션 프롬프트 사용
  → "이 프로젝트에 이미 코드가 있습니다. 현재 하네스를 분석하고..."
  → Claude가 기존 상태를 파악 → 개선점 제안

Step 3: 기존 설정과의 충돌 관리
  → 이미 ESLint, Prettier 등이 있다면 CLAUDE.md에 중복 규칙을 넣지 않음
  → 이미 CI가 있다면 Hook과의 역할 분담 결정

Step 4: 점진적 도입
  → 한 번에 모든 하네스를 추가하지 않음
  → CLAUDE.md + Settings만 먼저 → 사용하면서 확장
```

### 체크포인트 (자가 점검)

```
□ 기존 설정(린터, CI 등)과 하네스가 충돌하지 않는가
□ CLAUDE.md에 기존 도구가 이미 하는 일을 중복 기술하지 않았는가
□ 한 번에 모든 하네스를 추가하려는 유혹을 참았는가
□ 기존 팀 컨벤션을 존중하면서 하네스를 설정했는가
```

---

## 시나리오 6: 품질 에이전트 + 스킬 구축

> **학습 목표**: 01-frontend-analysis의 6-Layer 체계를 에이전트+스킬로 구현
> **적용 대상**: 시나리오 4에서 만든 프로젝트 + 이 프로젝트
> **소요**: 60~90분
> **선행 조건**: 시나리오 4 완료
> **관련 문서**: 01-frontend-analysis/GUIDE.md, 03-skill-creator-guide.md

### 배경

모든 하네스 구성 요소를 체험했습니다.
이제 이 프로젝트의 원래 목표인 **프론트엔드 품질 리뷰 에이전트**와
**품질 평가 스킬**을 구축합니다.

### Part A: 품질 리뷰 에이전트

```
Step 1: 에이전트 설계
  → 01-frontend-analysis/GUIDE.md의 6-Layer 체계를 기반으로
  → .claude/agents/quality-reviewer.md 작성
  → tools: Read, Grep, Glob, Bash (테스트 실행용)
  → model: opus (품질 판단은 강력한 모델)

Step 2: 체크리스트 내장
  → 에이전트 프롬프트에 6-Layer 평가 항목을 포함
  → 출력 형식 정의 (등급, 점수, 개선 권고)

Step 3: 실전 테스트
  → 시나리오 4에서 만든 프로젝트를 대상으로 품질 리뷰 실행
  → "서브에이전트를 사용하여 이 프로젝트의 프론트엔드 품질을 평가해줘"
  → 결과물의 유용성 평가
```

### Part B: 품질 평가 스킬 (Skill Creator 활용)

```
Step 4: 스킬 설계
  → UX 평가 스킬: ux-review (L1~L2 영역)
  → 접근성 감사 스킬: a11y-audit (L3 영역)
  → 코드 품질 스킬: code-quality (L6 영역)

Step 5: Skill Creator로 생성 + 평가
  → 03-skill-creator-guide.md의 워크플로우 따라 진행
  → "이 스킬을 만들어줘. before/after 비교도 해줘"
  → 벤치마크 결과(pass_rate, timing, tokens) 확인

Step 6: 에이전트에 스킬 연결
  → quality-reviewer 에이전트가 스킬을 활용하도록 구성
  → 에이전트가 필요에 따라 각 스킬을 호출하는 패턴 확인
```

### 체크포인트 (자가 점검)

```
□ 에이전트가 메인 대화를 오염시키지 않고 별도 컨텍스트에서 동작하는가
□ 6-Layer 평가 결과가 구체적이고 실행 가능한 개선 권고를 포함하는가
□ 스킬의 Progressive Disclosure가 작동하는가 (메타데이터 → 본문 → 보조 파일)
□ Skill Creator의 before/after 비교 결과가 유의미한 차이를 보이는가
□ 에이전트 + 스킬 조합이 수동 리뷰보다 일관된 결과를 내는가
```

### 기대 결과물

```
claude-harness/
└── .claude/
    ├── agents/
    │   └── quality-reviewer.md
    └── skills/
        ├── ux-review/
        │   └── SKILL.md
        ├── a11y-audit/
        │   └── SKILL.md
        └── code-quality/
            └── SKILL.md
```

---

## 시나리오 7: SI 레거시 Vue.js 대규모 프로젝트 하네스 전략

> **학습 목표**: SI로 구축된 대규모 Vue.js 레거시의 현실적 문제를 하네스로 제어하는 전략
> **적용 대상**: 사내 SI Vue.js 프로젝트 (또는 유사 구조 시뮬레이션)
> **소요**: 90~120분
> **선행 조건**: 시나리오 1~5 완료
> **난이도**: ■■■■■■

### SI Vue.js 프로젝트의 현실

일반적인 SI Vue.js 프로젝트는 다음과 같은 특성을 가집니다:

```
흔한 SI Vue.js 프로젝트 구조 (현실)

src/
├── views/                    ← 500줄 이상의 거대 컴포넌트 다수
│   ├── CUST_001.vue          ← 업무 코드 기반 네이밍 (의미 불명)
│   ├── CUST_002.vue
│   ├── ORD_REGIST_010.vue    ← 1,200줄짜리 주문등록 화면
│   └── ...                   ← 200~500개 파일
├── components/
│   ├── common/               ← "공통"이라 했지만 특정 화면 종속
│   └── biz/                  ← 재사용 불가능한 "비즈니스 컴포넌트"
├── api/
│   └── index.js              ← 모든 API를 하나의 파일에 (3,000줄+)
├── store/
│   └── index.js              ← 단일 Vuex 스토어 (2,000줄+)
├── mixins/                   ← 20개 이상의 mixin (어디서 쓰이는지 추적 불가)
├── utils/
│   └── common.js             ← 500줄짜리 "공통 유틸" (중복 함수 다수)
├── plugins/
│   └── axios.js              ← 인터셉터에 비즈니스 로직이 포함
└── assets/
    └── css/
        └── common.css        ← 5,000줄짜리 전역 CSS (!important 남발)
```

### SI 프로젝트의 고질적 문제

| # | 문제 | 증상 | 하네스 없이 Claude에게 시키면 |
|---|------|------|------------------------------|
| 1 | **거대 파일** | 한 파일 500~2,000줄 | 컨텍스트의 30%를 한 파일이 소비 |
| 2 | **업무 코드 네이밍** | `CUST_001.vue`, `fn_cmm_01()` | Claude가 파일 목적을 이해하지 못함 |
| 3 | **전역 상태 의존** | 모든 컴포넌트가 Vuex 직접 접근 | 수정 영향 범위를 파악할 수 없음 |
| 4 | **Mixin 지옥** | 20+ mixin, 다중 상속 충돌 | Claude가 mixin 우선순위를 놓침 |
| 5 | **암묵적 규칙** | 문서화되지 않은 팀 컨벤션 | Claude가 기존 패턴을 무시하고 "모범 답안"을 강요 |
| 6 | **jQuery/직접 DOM** | Vue 안에서 `$()` 사용 | Claude가 이를 "수정"하려 해서 기존 기능이 깨짐 |
| 7 | **테스트 부재** | 테스트 파일 0개 | 검증 수단이 없어 변경의 안전성 확인 불가 |
| 8 | **Options API + Vue 2** | Composition API 미적용 | Claude가 자동으로 Vue 3 패턴을 적용하려 함 |

### 실습 절차

#### Part A: 탐색 — SI 프로젝트 특화 분석

```
Step 1: SI 프로젝트 특화 탐색 프롬프트 사용

  "이 프로젝트를 분석하세요. SI 레거시 프로젝트입니다.
   일반적인 모범 사례와 다른 패턴이 많을 수 있으니,
   현재 코드가 실제로 사용하는 패턴을 파악하는 데 집중하세요.

   특히 확인할 것:
   - Vue 버전 (2 vs 3), Options vs Composition API
   - 상태 관리 패턴 (Vuex/Pinia, 직접 접근 vs getter/action)
   - 네이밍 규칙 (업무 코드 기반인지, 영문 의미 기반인지)
   - 파일 크기 분포 (500줄 이상 파일이 몇 개인지)
   - mixin/plugin 의존 관계
   - CSS 전략 (scoped, global, CSS modules, !important 빈도)
   - 직접 DOM 조작 여부 (jQuery, document.querySelector 등)
   - 테스트 존재 여부
   - API 호출 패턴 (중앙 집중 vs 컴포넌트 내 직접 호출)"

Step 2: 위험 지도(Risk Map) 작성

  → Claude에게 다음 형태의 위험 지도를 만들도록 요청:

  | 영역 | 위험 수준 | 이유 | 하네스 대응 |
  |------|----------|------|------------|
  | views/ | 높음 | 거대 파일, 수정 시 사이드이펙트 | Rule: 수정 범위 제한 |
  | store/ | 높음 | 전역 상태, 영향 범위 불명 | Rule: store 수정 금지 or 승인 필수 |
  | mixins/ | 높음 | 다중 상속, 추적 어려움 | Rule: mixin 신규 생성 금지 |
  | api/ | 중간 | 단일 파일, 구조 복잡 | Skill: API 추가 패턴화 |
  | components/ | 중간 | 재사용성 낮음 | Rule: 새 컴포넌트 패턴 가이드 |
```

#### Part B: CLAUDE.md — SI 프로젝트 특화 설계

```
Step 3: CLAUDE.md에 "하지 말 것"을 명확하게 기술

  SI 프로젝트에서 CLAUDE.md의 가장 중요한 역할은
  Claude가 "개선하려는 충동"을 억제하는 것입니다.

  핵심 규칙 예시:

  ## 절대 규칙 (IMPORTANT)

  - YOU MUST NOT refactor existing code unless explicitly asked
  - YOU MUST NOT convert Options API to Composition API
  - YOU MUST NOT remove jQuery or direct DOM manipulation in existing files
  - YOU MUST NOT change the existing naming convention (업무코드 기반)
  - YOU MUST follow the EXISTING patterns in this codebase, not textbook patterns
  - 기존 파일 수정 시 기존 스타일을 그대로 유지할 것

  ## 기존 패턴 (Claude가 추측할 수 없는 것)

  - 네이밍: 화면은 업무코드_순번.vue (예: CUST_001.vue)
  - API 호출: src/api/index.js의 기존 함수 형태를 따를 것
  - 상태: this.$store.state 직접 접근 패턴 사용 중 (getter 미사용)
  - CSS: scoped 없음, 전역 common.css에 추가하는 패턴
  - Mixin: 새로운 mixin 생성 금지, 기존 mixin만 사용

Step 4: 기존 패턴 파일(@참조) 준비

  → CLAUDE.md에서 직접 설명하면 너무 길어지므로,
  → docs/existing-patterns.md에 기존 코드의 패턴을 정리하고 @참조
  → Claude에게 "기존 코드 5~10개를 샘플링하여 패턴을 정리해줘"라고 요청
```

#### Part C: Rules — 영역별 보호 규칙

```
Step 5: 위험 영역별 Rule 생성

  rules/views-legacy.md:
    paths: "src/views/**"
    → 기존 파일 수정 시 동일 패턴 유지 강제
    → 새 파일 생성 시에만 개선된 패턴 허용 (점진적 개선)
    → 500줄 초과 파일은 수정 범위를 함수 단위로 제한

  rules/store-protection.md:
    paths: "src/store/**"
    → store 구조 변경 금지
    → 새 state/mutation/action 추가만 허용
    → 기존 state 이름 변경 금지

  rules/api-convention.md:
    paths: "src/api/**"
    → 기존 API 함수 형태를 따라 새 API 추가
    → axios 인터셉터 수정 금지

  rules/new-features.md:
    paths: "src/views/new/**" (새 기능 디렉토리)
    → 새 기능은 Composition API + <script setup> 허용
    → 새 기능은 Pinia 허용 (기존 Vuex와 공존)
    → 새 기능은 scoped CSS 필수

Step 6: "기존 vs 신규" 이중 전략 확인

  → 기존 코드: 패턴 유지, 최소 수정, 리팩터링 금지
  → 신규 코드: 모범 사례 적용 가능 (별도 디렉토리)
  → 이 이중 전략이 Rules의 paths로 깔끔하게 분리되는지 확인
```

#### Part D: Agent — 안전한 수정을 위한 영향 분석

```
Step 7: 영향 분석 에이전트 구축

  .claude/agents/impact-analyzer.md:
    → 파일 수정 전 영향 범위 분석 전문
    → "이 컴포넌트를 수정하면 어디에 영향이 가는지"
    → mixin 참조 추적, store 의존 추적, 이벤트 버스 추적
    → tools: Read, Grep, Glob (수정 권한 없음)
    → model: opus

  사용 패턴:
    "서브에이전트를 사용하여 CUST_001.vue를 수정했을 때의
     영향 범위를 분석해줘. mixin, store, 이벤트 버스 의존성을
     모두 추적해줘."

Step 8: 동작 확인
  → 실제 파일 하나를 대상으로 영향 분석 실행
  → 분석 결과를 확인한 후에만 수정 진행
```

### 체크포인트 (자가 점검)

```
□ Claude가 기존 코드를 "모범 사례"로 리팩터링하려는 충동이 억제되는가
□ Options API → Composition API 자동 변환이 차단되는가
□ 업무 코드 네이밍 규칙을 Claude가 따르는가
□ 기존 파일과 신규 파일에 다른 규칙이 적용되는가 (이중 전략)
□ 거대 파일 작업 시 컨텍스트가 과도하게 소비되지 않는가
□ 영향 분석 에이전트가 수정 전 의존성을 정확히 파악하는가
□ store/mixin 수정이 적절히 보호되는가
```

### 기대 결과물

```
si-vue-project/
├── CLAUDE.md                          ← "하지 말 것" 중심, 기존 패턴 기술
├── docs/
│   └── existing-patterns.md           ← 기존 코드 패턴 정리 (@참조)
└── .claude/
    ├── settings.json
    ├── rules/
    │   ├── views-legacy.md            ← 기존 화면 보호
    │   ├── store-protection.md        ← 전역 상태 보호
    │   ├── api-convention.md          ← API 패턴 강제
    │   └── new-features.md            ← 신규 기능은 모범 사례 허용
    └── agents/
        └── impact-analyzer.md         ← 수정 전 영향 분석
```

### SI Vue.js 하네스 전략 요약

```
핵심 원칙: "고치지 마라, 지켜라"

일반 프로젝트:  CLAUDE.md = "이렇게 해라" (지향점 제시)
SI 프로젝트:   CLAUDE.md = "이것만은 하지 마라" (제약 조건 제시)

┌─────────────────────────────────────────────┐
│  기존 코드 영역        │  신규 코드 영역      │
│  ─────────────        │  ─────────────      │
│  패턴 유지 강제         │  모범 사례 적용      │
│  리팩터링 금지          │  Composition API    │
│  Options API 유지      │  Pinia 허용         │
│  전역 CSS 유지         │  scoped CSS 필수    │
│  업무코드 네이밍        │  의미 기반 네이밍     │
│                       │                     │
│  rules/*-legacy.md     │  rules/new-*.md     │
└─────────────────────────────────────────────┘
```

---

## 시나리오 8: SI 레거시 Spring Boot 대규모 프로젝트 하네스 전략

> **학습 목표**: SI로 구축된 대규모 Spring Boot 레거시의 현실적 문제를 하네스로 제어하는 전략
> **적용 대상**: 사내 SI Spring Boot 프로젝트 (또는 유사 구조 시뮬레이션)
> **소요**: 90~120분
> **선행 조건**: 시나리오 1~5 완료
> **난이도**: ■■■■■■

### SI Spring Boot 프로젝트의 현실

```
흔한 SI Spring Boot 프로젝트 구조 (현실)

src/main/java/com/company/project/
├── controller/                     ← 500줄+ 컨트롤러, 비즈니스 로직 혼재
│   ├── CustController.java         ← @RequestMapping 수십 개
│   ├── OrdController.java          ← Service 우회, 직접 Repository 호출
│   └── ...                         ← 100~300개 컨트롤러
├── service/
│   ├── impl/                       ← 인터페이스 + Impl 무조건 분리 (의미 없음)
│   │   ├── CustServiceImpl.java    ← 2,000줄, 30+ 메서드
│   │   └── ...
│   ├── CustService.java
│   └── ...
├── mapper/                         ← MyBatis 매퍼 인터페이스
│   ├── CustMapper.java
│   └── ...
├── vo/                             ← VO/DTO 혼용, 수백 개
│   ├── CustVO.java                 ← 필드 50+개, getter/setter 수백 줄
│   ├── CustReqVO.java
│   ├── CustResVO.java
│   └── ...
├── config/                         ← XML→Java 설정 혼재
│   └── SecurityConfig.java         ← 복잡한 커스텀 인증 체계
├── interceptor/                    ← 비즈니스 로직이 포함된 인터셉터
│   └── AuthInterceptor.java
├── util/                           ← 3,000줄짜리 CommonUtil.java
│   └── CommonUtil.java
└── exception/                      ← 포괄적 catch로 에러 삼킴

src/main/resources/
├── mapper/                         ← MyBatis XML (동적 SQL 수백 줄)
│   ├── CustMapper.xml              ← <if>, <choose>, <foreach> 중첩
│   └── ...
├── application.yml                 ← 프로파일별 설정 혼재
└── logback.xml

build.gradle (또는 pom.xml)
├── 의존성 100+개
├── 버전 충돌 다수
└── 사내 Nexus 의존성 포함
```

### SI Spring Boot 프로젝트의 고질적 문제

| # | 문제 | 증상 | 하네스 없이 Claude에게 시키면 |
|---|------|------|------------------------------|
| 1 | **Fat Controller** | 컨트롤러에 비즈니스 로직 | Claude가 계층 분리를 "수정"하려 해서 호출 체인이 깨짐 |
| 2 | **MyBatis XML 동적 SQL** | 수백 줄 XML | Claude가 JPA/QueryDSL로 변환하려 함 |
| 3 | **Interface + Impl 강제** | 의미 없는 인터페이스 분리 | Claude가 "불필요하니 제거"하려 함 |
| 4 | **VO 지옥** | 같은 엔티티에 VO 5~10개 | Claude가 record로 통합하려 함 |
| 5 | **CommonUtil 거대 클래스** | 3,000줄 static 메서드 | Claude가 분리를 시도하면 참조 수백 개가 깨짐 |
| 6 | **사내 프레임워크** | 자체 BaseController, BaseService | Claude가 Spring 표준으로 대체하려 함 |
| 7 | **수동 트랜잭션** | @Transactional 누락, 수동 commit | Claude가 선언적 트랜잭션으로 변환하면 기존 로직 충돌 |
| 8 | **테스트 부재** | JUnit 테스트 0개 | 수정의 안전성 확인 불가 |
| 9 | **사내 Nexus 의존성** | 비공개 라이브러리 | Claude가 모르는 API, 문서 없음 |

### 실습 절차

#### Part A: 탐색 — SI Spring Boot 특화 분석

```
Step 1: SI Spring Boot 특화 탐색 프롬프트

  "이 Spring Boot 프로젝트를 분석하세요. SI 레거시 프로젝트입니다.
   현재 코드가 실제로 사용하는 패턴을 파악하는 데 집중하세요.
   교과서적 패턴과 다를 수 있으며, 그것이 정상입니다.

   특히 확인할 것:
   - Spring Boot 버전, Java 버전
   - 데이터 접근: JPA vs MyBatis vs JDBC Template
   - VO/DTO/Entity 분리 전략 (또는 미분리)
   - 계층 구조: Controller → Service → Mapper 흐름이 일관적인지
   - 사내 프레임워크: BaseController, BaseService 등 상속 구조
   - 설정 방식: XML vs Java Config vs application.yml 혼재 여부
   - 인증/인가: Spring Security vs 커스텀 인터셉터
   - 빌드: Gradle vs Maven, 사내 Nexus 의존성
   - 트랜잭션: @Transactional vs 수동 commit
   - CommonUtil 같은 거대 유틸 클래스의 존재와 규모"

Step 2: 계층별 의존성 지도 작성

  → Controller → Service → Mapper 흐름에서 이탈하는 패턴 식별
  → "Controller가 직접 Mapper를 호출하는 곳이 몇 개인가?"
  → "Service가 다른 Service를 직접 호출하는 순환 의존이 있는가?"
  → "Interceptor에 비즈니스 로직이 있는가?"
```

#### Part B: CLAUDE.md — Spring Boot SI 특화 설계

```
Step 3: CLAUDE.md "절대 규칙" 작성

  ## 절대 규칙 (IMPORTANT)

  - YOU MUST NOT convert MyBatis to JPA or QueryDSL
  - YOU MUST NOT remove Interface + Impl pattern (even if seemingly unnecessary)
  - YOU MUST NOT refactor CommonUtil.java (영향 범위 수백 개 파일)
  - YOU MUST NOT change the VO/DTO naming convention
  - YOU MUST NOT modify existing transaction handling patterns
  - YOU MUST NOT replace custom framework classes (BaseController, BaseService)
  - 새 코드 작성 시에도 기존 프로젝트의 패턴을 따를 것

  ## 프로젝트 고유 패턴 (Claude가 추측할 수 없는 것)

  - 데이터 접근: MyBatis (XML 매퍼), JPA 사용 안 함
  - VO 규칙: 요청은 *ReqVO, 응답은 *ResVO, DB 매핑은 *VO
  - 계층: Controller → Service(Interface+Impl) → Mapper
  - 모든 Controller는 BaseController를 상속
  - 모든 Service는 BaseService를 상속
  - 인증: AuthInterceptor (Spring Security 미사용)
  - 공통 함수: CommonUtil.static메서드() 호출 패턴

  ## 빌드/테스트

  - 빌드: ./gradlew build (또는 mvn package)
  - 사내 Nexus: settings.gradle에 repository 설정 필요
  - 테스트: 현재 없음 — 새 코드에는 추가 필요

Step 4: MyBatis XML 패턴 문서 준비

  → docs/mybatis-patterns.md에 기존 XML 패턴을 정리
  → 동적 SQL 패턴, resultMap 규칙, 네이밍 규칙
  → Claude에게 "기존 Mapper XML 5개를 샘플링하여 패턴을 정리해줘"
```

#### Part C: Rules — 계층별 보호 규칙

```
Step 5: 계층별 Rule 생성

  rules/controller.md:
    paths: "**/controller/**"
    → 새 엔드포인트 추가 시 기존 컨트롤러 패턴 따를 것
    → BaseController 상속 필수
    → 비즈니스 로직은 Service로 위임 (기존 코드는 수정 안 함)

  rules/service.md:
    paths: "**/service/**"
    → Interface + Impl 패턴 유지 필수
    → BaseService 상속 필수
    → 새 Service 추가 시 기존 패턴 그대로 따를 것

  rules/mapper.md:
    paths: "**/mapper/**", "**/*Mapper.xml"
    → MyBatis XML 형태 유지
    → 동적 SQL 패턴은 기존 XML을 참고
    → JPA 어노테이션 사용 금지

  rules/vo.md:
    paths: "**/vo/**"
    → 네이밍: *ReqVO, *ResVO, *VO 규칙 준수
    → Lombok @Data 사용 패턴 유지 (record 변환 금지)
    → 기존 VO 필드 삭제/이름변경 금지

  rules/new-modules.md:
    paths: "src/main/java/**/new/**" (신규 모듈 디렉토리)
    → 신규 모듈은 개선된 패턴 적용 가능
    → JPA 사용 가능 (기존 MyBatis와 공존)
    → DTO record 사용 가능
    → 단, 기존 모듈과 인터페이스할 때는 기존 VO 패턴 사용
```

#### Part D: Agent + Skill — SI 특화 도구

```
Step 6: SQL 영향 분석 에이전트

  .claude/agents/sql-impact-analyzer.md:
    → MyBatis XML 수정 시 영향 범위 분석
    → Mapper 인터페이스 → Service → Controller 역추적
    → "이 쿼리를 수정하면 어느 API가 영향을 받는가"
    → tools: Read, Grep, Glob (수정 권한 없음)

Step 7: CRUD 생성 스킬

  .claude/skills/crud-gen/SKILL.md:
    → SI 프로젝트 패턴에 맞는 CRUD 세트 생성
    → Controller + Service(Interface+Impl) + Mapper + XML + VO 세트
    → 기존 프로젝트 패턴을 정확히 따르는 보일러플레이트

Step 8: 동작 확인
  → 새 업무(예: "상품 관리 CRUD")를 crud-gen 스킬로 생성
  → 생성된 코드가 기존 프로젝트 패턴과 일관되는지 확인
  → sql-impact-analyzer로 기존 쿼리 수정 시 영향 분석 테스트
```

### 체크포인트 (자가 점검)

```
□ Claude가 MyBatis를 JPA로 변환하려는 시도가 차단되는가
□ Interface + Impl 패턴이 유지되는가 (Claude가 제거하지 않는가)
□ 새 코드도 기존 프로젝트의 VO 네이밍을 따르는가
□ CommonUtil 수정이 차단되는가
□ 기존 코드와 신규 코드에 다른 규칙이 적용되는가
□ CRUD 생성 스킬이 기존 패턴과 일관된 코드를 생성하는가
□ SQL 영향 분석 에이전트가 쿼리 변경의 영향 범위를 파악하는가
□ 사내 프레임워크(Base* 클래스)가 보호되는가
```

### 기대 결과물

```
si-springboot-project/
├── CLAUDE.md                           ← "절대 규칙" 중심, 기존 패턴 기술
├── docs/
│   ├── existing-patterns.md            ← 코드 패턴 정리
│   └── mybatis-patterns.md             ← MyBatis XML 패턴 정리
└── .claude/
    ├── settings.json
    ├── rules/
    │   ├── controller.md               ← 컨트롤러 계층 보호
    │   ├── service.md                  ← 서비스 계층 보호
    │   ├── mapper.md                   ← MyBatis 보호
    │   ├── vo.md                       ← VO 패턴 보호
    │   └── new-modules.md              ← 신규 모듈은 개선 허용
    ├── agents/
    │   └── sql-impact-analyzer.md      ← SQL 변경 영향 분석
    └── skills/
        └── crud-gen/
            └── SKILL.md                ← SI 패턴 CRUD 생성기
```

### SI Spring Boot 하네스 전략 요약

```
핵심 원칙: "레거시를 존중하고, 새 코드만 개선하라"

┌──────────────────────────────────────────────────────┐
│  기존 코드 영역             │  신규 코드 영역          │
│  ─────────────             │  ─────────────          │
│  MyBatis XML 유지           │  JPA 허용 (공존)        │
│  Interface + Impl 유지      │  Impl만도 허용          │
│  VO 패턴 유지               │  record DTO 허용        │
│  BaseController 상속        │  표준 @RestController   │
│  CommonUtil 사용            │  도메인별 유틸 분리      │
│  수동 트랜잭션 유지          │  @Transactional 사용    │
│                             │                        │
│  rules/controller.md        │  rules/new-modules.md  │
│  rules/service.md           │                        │
│  rules/mapper.md            │                        │
│  rules/vo.md                │                        │
└──────────────────────────────────────────────────────┘

에이전트 전략:
  수정 전 → sql-impact-analyzer로 영향 분석
  신규 시 → crud-gen 스킬로 기존 패턴에 맞는 보일러플레이트 생성
```

---

## 시나리오 7~8 공통: SI 프로젝트 하네스의 핵심 차이

일반 프로젝트와 SI 레거시 프로젝트의 하네스 전략은 근본적으로 다릅니다:

| 관점 | 일반 프로젝트 | SI 레거시 프로젝트 |
|------|-------------|-------------------|
| CLAUDE.md 핵심 | "이렇게 해라" (지향점) | **"이것만은 하지 마라" (제약 조건)** |
| Claude의 역할 | 최적의 코드 생성 | **기존 패턴에 맞는 코드 생성** |
| 리팩터링 | 권장 | **명시적 요청 없으면 금지** |
| 모범 사례 | 항상 적용 | **신규 코드에만 조건부 적용** |
| Rules 방향 | "이 패턴을 따라라" | **"이 영역을 건드리지 마라"** |
| Agent 용도 | 품질 향상 | **수정 전 영향 분석 (안전망)** |
| Skill 용도 | 새 패턴 생성 | **기존 패턴 복제 (일관성 유지)** |
| 가장 큰 위험 | 품질 낮은 코드 | **Claude가 "개선"하며 기존 기능을 깨뜨리는 것** |

---

## 전체 학습 경로 요약

```
S1: CLAUDE.md + Settings     "최소한으로 시작하는 감각"
 ↓
S2: Rules + Skills           "문제가 생기면 추가하는 감각"
 ↓
S3: Agent + Hook             "분리와 자동화가 필요한 순간을 아는 감각"
 ↓
S4: 새 프로젝트 적용          "전략을 처음부터 적용하는 실전 경험"
 ↓
S5: 기존 프로젝트 마이그레이션 "기존 환경과 공존하는 실전 경험"
 ↓
S6: 에이전트 + 스킬 구축      "프로젝트 원래 목표 달성"
 ↓
S7: SI Vue.js 레거시          "레거시를 보호하면서 AI를 활용하는 감각"
 ↓
S8: SI Spring Boot 레거시     "백엔드 레거시를 보호하면서 AI를 활용하는 감각"
```

### 각 시나리오에서 체득하는 Anthropic 원칙

| 시나리오 | 체득하는 원칙 |
|---------|-------------|
| S1 | `/init` → 리파인, "제거해도 실수 안 하면 삭제" |
| S2 | 반응적 엔지니어링, Progressive Disclosure |
| S3 | 컨텍스트 격리, Hook(강제) vs CLAUDE.md(권고) |
| S4 | Explore→Plan→Implement→Commit, 검증 우선 |
| S5 | 점진적 도입, 기존 도구와 역할 분담 |
| S6 | 스킬 평가 기반 개발, 에이전트+스킬 조합 패턴 |
| S7 | **"하지 말 것" 중심 하네스, 이중 전략 (기존 보호 + 신규 개선)** |
| S8 | **계층별 보호, 영향 분석 에이전트, SI 패턴 복제 스킬** |

---

## 시작하기

**시나리오 1부터 시작하려면** Claude Code에서 다음을 입력하세요:

```
시나리오 1을 시작합니다.
03-practice/SCENARIO.md의 시나리오 1 절차에 따라 진행해주세요.
```
