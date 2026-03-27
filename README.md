# Creativity MAX

하네스 엔지니어링(Claude 기반)과 슬라이드덱 작성을 중심으로, 업무 생산성을 높이기 위한 개인 작업 공간입니다.
문서형 지식 베이스, 실전 적용 가이드, HTML 슬라이드 샘플을 한 저장소에 모아두는 것을 목표로 합니다.

## 저장소 목적

- Claude/AI 에이전트를 더 잘 활용하기 위한 하네스 엔지니어링 자료 축적
- 프론트엔드 품질 평가 체계와 실습 시나리오 정리
- 고급형 슬라이드덱 작성을 위한 프롬프트와 시각적 레퍼런스 보관
- 개인 업무 생산성 향상을 위한 재사용 가능한 작업 자산 정리

## 디렉토리 구조

```text
Creativity-MAX/
├── harness/
│   ├── 01-frontend-analysis/
│   ├── 02-harness-engineering-guide/
│   └── 03-practice/
├── slide-deck/
│   ├── docs/
│   └── src/
├── todo/
└── .claude/
```

## 주요 구성

### `harness/01-frontend-analysis`

프론트엔드 프로젝트를 3축, 6-Layer로 평가하기 위한 가이드 모음입니다.
사용자 경험, 접근성, 프레임워크 베스트 프랙티스, 컴포넌트 아키텍처, 코드 품질/보안/DX를 체계적으로 점검하는 구조를 제공합니다.

- `GUIDE.md`
  - 다른 프로젝트의 `analysis/` 폴더로 복사해 적용하는 운영형 가이드
  - 결과 산출물 구조, 종합 등급 기준, 적용 방법까지 포함
- `frontend-quality-assessment-guide.md`
  - 같은 평가 체계를 담은 변형 문서
  - 에이전트 실행 프롬프트 중심으로 바로 사용할 수 있게 정리

### `harness/02-harness-engineering-guide`

Claude 기반 하네스 엔지니어링을 개념부터 전략, 레퍼런스, 프레임워크 예시까지 정리한 핵심 문서 묶음입니다.

- `01-why-harness-engineering.md`
  - 하네스 엔지니어링의 개념과 필요성
  - 반복 지시, 품질 기준 불일치, 온보딩 비용 같은 문제를 어떻게 해결하는지 설명
- `02-separate-agent-benefits.md`
  - 메인 에이전트와 별도 서브에이전트 분리의 기술적 이점 정리
  - 컨텍스트 오염, 독립 추론, 리뷰 신뢰도 관점에서 설명
- `03-skill-creator-guide.md`
  - Anthropic의 Skill Creator를 활용한 스킬 생성, 테스트, 평가, 최적화 흐름 정리
- `04-claude-directory-reference.md`
  - `.claude/` 디렉토리 구성 요소 전체 레퍼런스
  - `CLAUDE.md`, Skills, Agents, Rules, Hooks, Settings, MCP, Memory의 역할과 위치 정리
- `05-framework-best-practices.md`
  - Vue.js, React.js, Spring Boot 프로젝트별 하네스 예시
  - 복사용 템플릿이 아니라 참고용 설계 예시라는 점을 명확히 함
- `06-harness-engineering-strategy.md`
  - 이 저장소의 중심 문서
  - Anthropic 공식 자료 기반으로 Explore → Plan → Implement → Commit 흐름과 반응적 하네스 확장 전략을 정리

### `harness/03-practice`

하네스 엔지니어링을 실제로 체득하기 위한 단계별 실습 시나리오입니다.

- `SCENARIO.md`
  - 시나리오 1~3: 이 저장소 자체에 최소 기반, Rules/Skills, Agent/Hook 적용
  - 시나리오 4~6: 새 프로젝트 적용, 기존 프로젝트 마이그레이션, 품질 에이전트 + 스킬 구축
  - 시나리오 7~8: SI 레거시 Vue.js/Spring Boot 프로젝트에 대한 현실적 하네스 전략

### `slide-deck`

슬라이드덱 작성 생산성을 높이기 위한 프롬프트와 HTML 샘플입니다.

- `docs/slide-deck-prompt.md`
  - Zen & Minimal, 다크모드, 편집디자인 감성의 고급형 슬라이드 레이아웃 규칙
  - 타이포그래피, 정렬, 차트, 애니메이션, 스크롤 스냅 규칙까지 포함
- `src/index.html`
  - 단일 HTML 기반 슬라이드덱 샘플
  - 10개 슬라이드, 스크롤 스냅, 숫자 카운터, 막대 차트, 순차 애니메이션 구현
  - 브라우저에서 바로 열어 시각 레퍼런스로 활용 가능

### `todo`

후속 아이디어나 임시 작업을 담기 위한 보조 공간입니다.
현재는 구조만 준비되어 있습니다.

## 추천 사용 흐름

1. `harness/02-harness-engineering-guide/06-harness-engineering-strategy.md`로 전체 전략을 먼저 파악합니다.
2. `04-claude-directory-reference.md`로 `.claude` 구성 요소의 역할과 우선순위를 확인합니다.
3. 필요 시 `05-framework-best-practices.md`를 참고해 현재 프로젝트 스택에 맞는 방향만 가져옵니다.
4. 프론트엔드 품질 점검이 필요할 때 `harness/01-frontend-analysis/GUIDE.md`를 대상 프로젝트에 복사해 사용합니다.
5. 실전 감각을 익히려면 `harness/03-practice/SCENARIO.md`를 시나리오 순서대로 진행합니다.
6. 슬라이드덱 작업이 필요할 때 `slide-deck/docs/slide-deck-prompt.md`와 `slide-deck/src/index.html`을 함께 참고합니다.

## 이 저장소의 성격

- 코드 실행 중심의 애플리케이션 저장소가 아니라 문서와 레퍼런스 중심의 작업 저장소입니다.
- 빌드 파이프라인이나 패키지 매니저 기반 프로젝트 구조는 아직 없습니다.
- 현재 바로 실행 가능한 산출물은 `slide-deck/src/index.html`의 정적 HTML 슬라이드 샘플입니다.

## 운영 메모

- 이 저장소는 개인 업무 생산성 자산을 담는 공간이므로 프라이빗 레포지토리 운영을 권장합니다.
- 로컬 전용 Claude 설정 파일인 `.claude/settings.local.json`은 원격 저장소에 올리지 않도록 관리합니다.
