# Air-Gap Agent Creator 사용 가이드

## 개요

Air-Gap Agent Creator는 **폐쇄망 환경**에서 Claude Code CLI를 활용하여, 대규모 Vue.js + Spring Boot 프로젝트에 맞춤형 개발/품질 에이전트를 자동 생성하는 도구입니다.

### 핵심 특징

- **시그니처 기반 변이 탐지**: 표준이 느슨한 SI 프로젝트에서도 모든 코딩 패턴 변이를 자동으로 발견합니다.
- **200k 컨텍스트 최적화**: 대규모 코드베이스를 3단계 점진적 스캔으로 분석하여 컨텍스트 한계 내에서 동작합니다.
- **범용 에이전트 크리에이터**: 4개 기본 에이전트 외에도 프로젝트 특성에 맞는 커스텀 에이전트를 생성할 수 있습니다.
- **완전 오프라인**: 외부 네트워크 연결 없이 동작하며, 표준 Unix 유틸리티만 사용합니다.

---

## 프로젝트 파일 구조

```
air-gap-agent/
├── .claude/agents/
│   └── orchestrator.md
├── scripts/
│   ├── scan/
│   │   ├── skeleton.sh
│   │   ├── signature-fe.sh
│   │   ├── signature-be.sh
│   │   ├── cluster.sh
│   │   └── focus.sh
│   └── util/
│       ├── token-estimate.sh
│       └── validate-agent.sh
├── templates/
│   ├── _base.md
│   ├── fe-dev.md
│   ├── fe-quality.md
│   ├── be-dev.md
│   └── be-quality.md
├── package/
│   ├── install.sh
│   └── bundle.sh
├── IDEATION.md
├── AUDIT.md
└── GUIDE.md
```

---

## 파일별 상세 설명

### 오케스트레이터 에이전트

#### `.claude/agents/orchestrator.md`

오케스트레이터의 본체입니다. Claude Code CLI의 커스텀 에이전트 표준(`.claude/agents/*.md`)을 따르며, 다음 7단계 워크플로우를 자동으로 수행합니다:

1. 대상 프로젝트 경로 입력받기
2. 뼈대 스캔 (구조 파악)
3. 시그니처 스캔 (전체 파일의 구조적 뼈대 추출)
4. 클러스터 분석 (패턴 변이 탐지 및 사용자 보정)
5. 포커스 스캔 (클러스터별 대표 파일 전문 읽기)
6. 에이전트 생성 (템플릿 + 분석 데이터로 .md 파일 생성)
7. 최종 검토

---

### 분석 스크립트 (`scripts/scan/`)

모든 스크립트는 순수 Bash로 작성되어 있으며, 외부 의존성이 없습니다. JSON 처리는 `jq`가 있으면 사용하고, 없으면 `grep`/`sed`/`awk`로 대체합니다.

#### `skeleton.sh` — 1단계: 뼈대 스캔

프로젝트의 코드 내용을 읽지 않고 **구조만** 파악합니다.

```bash
bash scripts/scan/skeleton.sh /path/to/project
```

**수집 항목**:
- 디렉토리 트리 (depth 4)
- 확장자별 파일 수 (.vue, .ts, .js, .java 등)
- `package.json` 의존성 및 스크립트
- `pom.xml` / `build.gradle` 의존성
- 설정 파일 내용 (vite.config, application.yml 등)
- 테스트 디렉토리 및 파일 수

**출력**: Markdown 형식의 리포트 (~10-15k 토큰)

**참고**: 설정 파일 중 비밀번호, 시크릿 키 등 민감한 값은 자동으로 `[MASKED]` 처리됩니다.

---

#### `signature-fe.sh` — 2단계: 프론트엔드 시그니처 추출

모든 Vue/TypeScript/JavaScript 파일에서 **코드 내용이 아닌 구조적 시그니처**를 추출합니다.

```bash
# 기본: 전체 스캔 → stdout
bash scripts/scan/signature-fe.sh /path/to/project

# 특정 하위 디렉토리만 스캔
bash scripts/scan/signature-fe.sh /path/to/project src/views

# 대규모 프로젝트: 자동 분할 모드 (디렉토리별 개별 .md 파일 생성)
bash scripts/scan/signature-fe.sh /path/to/project --split --outdir /path/to/project/.claude/.analysis
```

**Vue 파일에서 추출하는 항목**:
- `<script setup>` vs `<script>` (Options API vs Composition API)
- TypeScript 사용 여부
- import 목록
- `defineProps`, `defineEmits`, `defineExpose` 호출
- `ref`, `reactive`, `computed` 등 반응형 상태 선언
- 함수 선언 (이름만, 본문 제외)
- 스토어 사용 패턴 (Pinia vs Vuex vs 없음)
- API 호출 패턴 (axios, fetch 등)
- 템플릿 루트 엘리먼트

**TS/JS 파일에서 추출하는 항목**:
- 파일 역할 자동 감지 (store, router, api, composable, utility 등)
- import/export 목록
- 함수/상수/클래스 선언
- Pinia 스토어 정의 감지

**출력**: 파일별 시그니처 리포트 (~30-70k 토큰)

**대규모 프로젝트 팁**:

`--split` 모드를 사용하면 소스 루트(`src/`)의 하위 디렉토리별로 개별 `.md` 파일이 자동 생성됩니다:

```bash
bash scripts/scan/signature-fe.sh /path/to/project --split --outdir .claude/.analysis
# 생성되는 파일:
#   .claude/.analysis/_index-fe.md          ← 인덱스 (파일 목록 + 토큰 추정치)
#   .claude/.analysis/sig-fe-views.md       ← views 디렉토리 시그니처
#   .claude/.analysis/sig-fe-components.md  ← components 디렉토리 시그니처
#   .claude/.analysis/sig-fe-stores.md      ← stores 디렉토리 시그니처
#   ...
```

인덱스 파일(`_index-fe.md`)에는 각 파일의 토큰 추정치가 포함되어 있어, 오케스트레이터가 토큰 예산 내에서 **필요한 파일만 선택적으로 로드**할 수 있습니다.

---

#### `signature-be.sh` — 2단계: 백엔드 시그니처 추출

모든 Java 파일에서 **어노테이션, 클래스 선언, 메서드 시그니처**를 추출합니다.

```bash
# 기본: 전체 스캔 → stdout
bash scripts/scan/signature-be.sh /path/to/project

# 특정 레이어만 스캔
bash scripts/scan/signature-be.sh /path/to/project --layer=controller

# 대규모 프로젝트: 자동 분할 모드 (레이어별 개별 .md 파일 생성)
bash scripts/scan/signature-be.sh /path/to/project --split --outdir /path/to/project/.claude/.analysis
```

**추출 항목**:
- 패키지 선언
- import 목록
- 클래스 레벨 어노테이션 (`@RestController`, `@Service`, `@Repository` 등)
- 클래스 선언 (상속, 구현 포함)
- 메서드 시그니처 + 메서드 어노테이션 (본문 제외)
- 필드 선언 (Entity/DTO인 경우)
- 의존성 주입 방식 (생성자 vs 필드 vs Lombok)
- 반환 타입 패턴 (Controller인 경우: ResponseEntity vs 직접 반환 등)
- 매핑 스타일 (@GetMapping, @PostMapping 등)
- Lombok 사용 현황
- 예외 처리 패턴
- `@Transactional` 사용 현황

**`--layer` 옵션**: 컨텍스트가 부족할 때 특정 레이어만 스캔할 수 있습니다.

```bash
# Controller만 스캔
bash scripts/scan/signature-be.sh /path/to/project --layer=controller

# Service만 스캔
bash scripts/scan/signature-be.sh /path/to/project --layer=service
```

**`--split` 모드**: 레이어별로 개별 `.md` 파일이 자동 생성됩니다:

```bash
bash scripts/scan/signature-be.sh /path/to/project --split --outdir .claude/.analysis
# 생성되는 파일:
#   .claude/.analysis/_index-be.md          ← 인덱스 (파일 목록 + 토큰 추정치)
#   .claude/.analysis/sig-be-controller.md  ← Controller 시그니처
#   .claude/.analysis/sig-be-service.md     ← Service 시그니처
#   .claude/.analysis/sig-be-repository.md  ← Repository 시그니처
#   .claude/.analysis/sig-be-entity.md      ← Entity 시그니처
#   .claude/.analysis/sig-be-dto.md         ← DTO 시그니처
#   .claude/.analysis/sig-be-other.md       ← 미분류 파일
```

**출력**: 파일별 시그니처 리포트 (~40-80k 토큰)

---

#### `cluster.sh` — 2단계: 패턴 클러스터링

시그니처 리포트를 입력받아 **패턴별로 그룹화**합니다. 이 스크립트가 "표준 없는 SI 프로젝트" 문제를 해결하는 핵심입니다.

```bash
# 단일 파일 입력
bash scripts/scan/cluster.sh <시그니처-리포트-파일> [--type=fe|be]

# 다중 파일 입력 (분할 스캔 결과를 합쳐서 클러스터링)
bash scripts/scan/cluster.sh sig-fe-views.md sig-fe-components.md --type=fe

# 디렉토리 내 모든 sig-*.md 파일을 자동 수집하여 클러스터링
bash scripts/scan/cluster.sh --dir .claude/.analysis --type=fe
```

**FE 클러스터링 차원**:
- Script 타입 (script-setup vs options-api)
- TypeScript 사용 여부
- 상태 관리 (Pinia vs Vuex vs 없음)
- API 호출 패턴
- Import 경로 패턴 (alias `@/` vs 상대 경로)

**BE 클러스터링 차원**:
- 역할/레이어 (controller, service, repository, entity)
- 의존성 주입 방식
- Lombok 사용 패턴
- 예외 처리 패턴
- 트랜잭션 관리
- 반환 타입 패턴 (controller)
- 패키지 구조

**출력**: 클러스터 리포트 + 포커스 스캔 추천 대상 파일 목록 (~5-10k 토큰)

**출력 예시**:
```
| Pattern | Count | Example Files |
|---------|-------|---------------|
| script-setup | 312 | src/views/Home.vue, src/components/Header.vue |
| options-api | 45 | src/views/legacy/OldPage.vue |
```

---

#### `focus.sh` — 3단계: 대표 파일 전문 읽기

클러스터 리포트에서 추천된 대표 파일을 **전문 읽기**합니다.

```bash
bash scripts/scan/focus.sh <클러스터-리포트-파일> <프로젝트-루트> [--max-lines=200]
```

**동작 방식**:
- 클러스터 리포트의 "Recommended Focus Scan Targets" 섹션에서 파일 목록 추출
- 각 파일을 최대 `--max-lines` 줄까지 읽기 (기본: 300줄)
- 토큰 예산 초과 시 자동 중단 (180,000자 = ~45k 토큰)

**출력**: 클러스터 컨텍스트가 포함된 전체 파일 내용 (~30-60k 토큰)

---

### 유틸리티 스크립트 (`scripts/util/`)

#### `token-estimate.sh` — 토큰 수 추정

파일 또는 stdin의 대략적인 토큰 수를 계산합니다.

```bash
bash scripts/util/token-estimate.sh <파일>
# 또는
cat some-file.md | bash scripts/util/token-estimate.sh
```

**계산 방식**: 문자 수 / 3.5 (코드/영어/한국어 혼합 기준 휴리스틱)

---

#### `validate-agent.sh` — 에이전트 파일 검증

생성된 에이전트 `.md` 파일이 Claude Code 표준에 맞는지 검증합니다.

```bash
bash scripts/util/validate-agent.sh <에이전트-파일.md>
```

**검증 항목**:
- YAML frontmatter 존재 여부 (`---`로 시작/종료)
- 필수 필드 존재: `name`, `description`
- 이름 형식: 소문자 + 하이픈
- 본문 최소 길이 (5줄 이상)
- 토큰 수 경고 (15,000 초과 시)
- 미치환 플레이스홀더 (`{{...}}`) 감지

---

### 에이전트 템플릿 (`templates/`)

오케스트레이터가 프로젝트 분석 결과를 바탕으로 `{{PLACEHOLDER}}`를 치환하여 최종 에이전트를 생성할 때 사용하는 원본 템플릿입니다.

#### `_base.md` — 공통 프리앰블

모든 생성 에이전트에 포함되는 공통 규칙:
- 언어 정책 (프롬프트=영어, 응답=한국어)
- 범위 밖 파일 수정 금지
- 기존 패턴 우선 따르기
- 코드 품질 기본 규칙

#### `fe-dev.md` — 프론트엔드 개발 에이전트 템플릿

Vue.js 컴포넌트, 페이지, composable 개발을 돕는 에이전트의 뼈대:
- 프로젝트 컨텍스트 (프레임워크, 빌드 도구, 상태 관리)
- 발견된 코딩 패턴별 섹션 (패턴명, 빈도, 예제 파일, 코드 템플릿)
- 개발 워크플로우 (파일 생성 시 따라야 할 단계)
- Import 컨벤션, API 연동 패턴

#### `fe-quality.md` — 프론트엔드 품질 에이전트 템플릿

Vitest 테스트 작성, 코드 리뷰, 컨벤션 검사를 수행하는 에이전트의 뼈대:
- 테스트 인프라 정보
- 컴포넌트/Composable/Store 테스트 템플릿
- 코드 리뷰 체크리스트 (컨벤션, 보안, 성능)
- 패턴 변이 리포트 (레거시 vs 신규 패턴 구분)

#### `be-dev.md` — 백엔드 개발 에이전트 템플릿

Spring Boot Controller, Service, Repository 개발을 돕는 에이전트의 뼈대:
- 프로젝트 컨텍스트 (Spring Boot 버전, 빌드 도구, DB, ORM)
- 패키지 컨벤션
- 레이어별 코딩 패턴 (모든 변이 포함)
- API 엔드포인트 생성 워크플로우
- 의존성 주입, 예외 처리, 트랜잭션 패턴

#### `be-quality.md` — 백엔드 품질 에이전트 템플릿

JUnit 5 테스트 작성, 코드 리뷰, 컨벤션 검사를 수행하는 에이전트의 뼈대:
- Controller/Service/Repository/Integration 테스트 템플릿
- 코드 리뷰 체크리스트 (아키텍처, 보안, 성능, 예외 처리)
- 패턴 변이 리포트

---

### 패키징 (`package/`)

#### `install.sh` — 설치 스크립트

오케스트레이터와 스크립트/템플릿을 대상 환경에 설치합니다.

```bash
# 전역 설치 (모든 프로젝트에서 사용 가능)
bash package/install.sh --global

# 특정 프로젝트에 설치
bash package/install.sh --project /path/to/your-project
```

**전역 설치 시**:
- `~/.claude/agents/orchestrator.md` — 에이전트 등록
- `~/.claude/air-gap-agent/` — 스크립트와 템플릿

**프로젝트 설치 시**:
- `<project>/.claude/agents/orchestrator.md` — 에이전트 등록
- `<project>/.claude/air-gap-agent/` — 스크립트와 템플릿

#### `bundle.sh` — 패키징 스크립트

폐쇄망 반입용 `.tar.gz` 아카이브를 생성합니다.

```bash
bash package/bundle.sh
# 출력: air-gap-agent-20260331.tar.gz

bash package/bundle.sh --output=my-custom-name
# 출력: my-custom-name.tar.gz
```

---

### 문서

#### `IDEATION.md` — 설계 문서

프로젝트의 배경, 목적, 아키텍처 설계, 핵심 결정 사항을 기록합니다.

#### `AUDIT.md` — Q&A 감사 기록

아이디에이션 과정에서의 모든 질의응답과 결정 사항을 시간순으로 기록합니다.

#### `GUIDE.md` — 사용 가이드 (이 문서)

프로젝트 파일 설명과 사용 방법을 안내합니다.

---

## 사용 가이드

### 사전 요구사항

- Claude Code CLI (최신 버전)
- LiteLLM 프록시에 연결된 LLM (GLM 4.7 등)
- Bash, grep, sed, awk, find, sort, uniq, wc (표준 Unix 유틸리티)
- jq (선택사항 — 없으면 자동으로 grep/sed fallback 사용)

### 1단계: 패키징 (인터넷 환경)

```bash
cd air-gap-agent
bash package/bundle.sh
# → air-gap-agent-20260331.tar.gz 생성
```

### 2단계: 폐쇄망 반입 및 설치

```bash
# 승인된 매체를 통해 tar.gz 파일을 폐쇄망 내부로 이동

# 압축 해제
tar xzf air-gap-agent-20260331.tar.gz

# 대상 프로젝트에 설치
cd air-gap-agent
bash package/install.sh --project /path/to/your-vue-springboot-project
```

### 3단계: 오케스트레이터 실행

```bash
cd /path/to/your-vue-springboot-project
claude --agent orchestrator
```

오케스트레이터가 대화형으로 안내합니다:

1. **프로젝트 경로 확인** — 현재 프로젝트를 분석 대상으로 설정
2. **뼈대 스캔** — 프로젝트 구조와 의존성을 파악하고 결과를 보여줌
3. **시그니처 스캔** — 모든 파일의 구조적 뼈대를 추출
4. **클러스터 분석** — 패턴 변이를 발견하고 사용자에게 보여줌
   - "이 프로젝트에 3가지 Vue 컴포넌트 스타일이 있습니다"
   - "신규 코드에 선호하는 패턴은 무엇인가요?"
5. **포커스 스캔** — 각 패턴 클러스터의 대표 파일을 전문 읽기
6. **에이전트 생성** — 분석 결과를 바탕으로 4개 에이전트 .md 파일 생성
7. **최종 검토** — 생성된 에이전트를 제시하고 수정 기회 제공

### 4단계: 생성된 에이전트 사용

```bash
# 프론트엔드 개발 에이전트
claude --agent fe-dev

# 프론트엔드 품질 에이전트 (테스트 작성, 코드 리뷰)
claude --agent fe-quality

# 백엔드 개발 에이전트
claude --agent be-dev

# 백엔드 품질 에이전트 (테스트 작성, 코드 리뷰)
claude --agent be-quality
```

### 5단계: 에이전트 커스터마이징

생성된 에이전트는 `.claude/agents/` 디렉토리에 일반 Markdown 파일로 저장됩니다. 직접 편집하여 커스터마이징할 수 있습니다:

```bash
# 에이전트 파일 직접 편집
vi .claude/agents/fe-dev.md

# 편집 후 검증
bash .claude/air-gap-agent/scripts/util/validate-agent.sh .claude/agents/fe-dev.md
```

---

## 컨텍스트 관리 팁

200k 토큰 제한 내에서 대규모 프로젝트를 분석하기 위한 전략:

### 토큰 예산 배분

| 단계 | 예상 토큰 |
|------|-----------|
| 오케스트레이터 시스템 프롬프트 | ~8k |
| 뼈대 스캔 결과 | ~10k |
| FE 시그니처 (압축) | ~35k |
| BE 시그니처 (압축) | ~40k |
| 클러스터 분석 결과 | ~8k |
| 포커스 스캔 (15파일) | ~45k |
| 템플릿 읽기 | ~10k |
| 생성 에이전트 (4개) | ~14k |
| 대화 여유분 | ~30k |
| **합계** | **~200k** |

### 프로젝트가 매우 큰 경우

오케스트레이터가 자동으로 감지하고 세션을 분리하지만, 수동으로도 조절할 수 있습니다:

```bash
# FE만 먼저 분석하여 에이전트 생성
# (오케스트레이터에게 "프론트엔드 에이전트만 먼저 생성해 주세요"라고 요청)

# 새 세션에서 BE 분석
# (오케스트레이터에게 "백엔드 에이전트를 생성해 주세요"라고 요청)
```

---

## 문제 해결

### "jq: command not found" 경고

스크립트는 `jq` 없이도 동작합니다. `grep`/`sed`/`awk` fallback이 자동으로 사용됩니다. 다만 `jq`가 있으면 JSON 파싱이 더 정확합니다.

### 시그니처 스캔이 너무 오래 걸리는 경우

파일 수가 1,000개를 넘는 대규모 프로젝트에서는:
- `signature-fe.sh`에 하위 디렉토리를 지정: `bash signature-fe.sh /project src/views`
- `signature-be.sh`에 레이어 필터를 지정: `bash signature-be.sh /project --layer=controller`

### 생성된 에이전트에 `{{PLACEHOLDER}}`가 남아있는 경우

오케스트레이터가 분석 데이터로 치환하지 못한 플레이스홀더입니다. `validate-agent.sh`로 확인 후 수동으로 채워 넣으세요.

### 클러스터 분석 결과가 부정확한 경우

시그니처 추출은 정규식 기반(AST 파싱 아님)이므로, 비표준적인 코드 구조에서 오탐이 발생할 수 있습니다. 오케스트레이터가 클러스터 결과를 보여줄 때 사용자 보정 단계에서 수정하세요.
