# OpenCode / Oh My OpenCode 조사

## 조사 범위

- 조사일: 2026-03-28
- 조사 대상
  - OpenCode 공식 문서와 공식 GitHub 저장소
  - Oh My OpenCode 공식 사이트
  - Oh My OpenCode 공식 GitHub 저장소

## 1. OpenCode

### 무엇인가

OpenCode는 오픈소스 AI 코딩 에이전트입니다. 공식 문서 기준으로 터미널 기반 인터페이스, 데스크톱 앱, IDE 확장을 제공하며, GitHub 저장소 기준 최신 릴리스는 2026-03-26의 `v1.3.3`입니다.

### 핵심 특징

- 오픈소스 본체 런타임
- 터미널, 데스크톱, IDE 확장 제공
- 75개 이상의 LLM 공급자 지원
- 로컬 모델도 사용 가능
- 기본 에이전트 두 개 제공
  - `build`: 기본 개발용
  - `plan`: 읽기 중심 분석용
- LSP 지원
- TUI 중심 사용성
- 프로젝트 루트에 `AGENTS.md`를 생성하는 초기화 흐름 제공

### 설치와 진입

공식 문서는 macOS와 Linux에서 `brew install anomalyco/tap/opencode`를 권장합니다. 공식 Homebrew core 포뮬러보다 탭 버전이 더 빠르게 갱신된다고 명시합니다.

처음 사용자에게는 OpenCode 팀이 검증한 모델 묶음인 `OpenCode Zen`으로 시작하는 것을 권장합니다.

### 설정 방식

OpenCode는 JSON/JSONC 기반 설정을 사용합니다.

- 전역 설정: `~/.config/opencode/opencode.json`
- 프로젝트 설정: 프로젝트 루트의 `opencode.json`
- 부가 디렉토리: `.opencode/`
  - `agents/`
  - `commands/`
  - `plugins/`
  - `skills/`
  - `themes/`

공식 문서 기준으로 설정은 덮어쓰기가 아니라 병합됩니다.

### VS Code 연동

공식 IDE 문서 기준으로 VS Code, Cursor, Windsurf, VSCodium 등에서 통합 터미널에서 `opencode`를 실행하면 확장이 자동 설치됩니다.

추가로 다음 기능을 제공합니다.

- `Cmd+Esc`: OpenCode 빠른 실행
- `Cmd+Shift+Esc`: 새 세션 시작
- 현재 선택/탭 컨텍스트 공유
- 파일 참조 단축키 삽입

### 장점

- 본체가 깔끔하고 단순함
- 공급자 종속성이 낮음
- OpenCode Zen, GitHub Copilot, ChatGPT Plus, GitLab Duo 등 다양한 연결 경로가 있음
- 프로젝트별 설정과 전역 설정을 분리하기 좋음
- VS Code 통합이 비교적 단순함

### 단점 또는 한계

- 본체만 사용할 경우 멀티에이전트 오케스트레이션은 상대적으로 담백함
- 훅, 하네스, 방향이 강하게 잡힌 워크플로우는 사용자가 더 직접 설계해야 함
- 강한 자동화/장기 실행/오케스트레이션은 추가 플러그인 또는 구성 없이는 제한적일 수 있음

## 2. Oh My OpenCode

### 무엇인가

Oh My OpenCode는 OpenCode 위에 올라가는 서드파티 오케스트레이션 레이어입니다. 공식 사이트는 "OpenCode용 batteries-included agent harness"로 설명합니다.

중요한 점은 브랜딩과 구현 이름이 현재 과도기라는 점입니다.

- GitHub 저장소명: `oh-my-openagent`
- 예전 이름: `oh-my-opencode`
- 설치 패키지와 CLI 이름: 아직 `oh-my-opencode`
- 설정 파일도 기존 이름을 계속 인식

즉, 문서/저장소/패키지 이름이 완전히 통일된 상태는 아닙니다.

### 핵심 특징

- 기본 오케스트레이터 `Sisyphus`
- 문서/코드 탐색용 `Librarian`
- 코드베이스 탐색용 `Explore`
- 질의응답/자문용 `Oracle`
- 20개 이상의 내장 훅
- 기본 MCP 포함
  - Context7
  - grep.app
- LSP 지원 및 리팩터링 도구
- 세션 복구
- 컨텍스트 윈도우 관리
- 병렬 에이전트 오케스트레이션
- 모델 fallback 체계
- `doctor` 진단 명령 제공

### 설치 방식

공식 설치 가이드는 먼저 OpenCode를 설치한 뒤 다음을 권장합니다.

```bash
bunx oh-my-opencode install
```

대체 경로로 `npx oh-my-opencode install`도 안내합니다.

가이드에는 설치 후 런타임 자체는 독립 바이너리 형태로 동작하므로, 설치가 끝난 뒤 매번 Bun/Node 런타임이 필요한 것은 아니라고 적혀 있습니다.

### 설정 파일

공식 문서 기준 기본 위치는 다음과 같습니다.

- 사용자 전역: `~/.config/opencode/oh-my-opencode.json`
- 프로젝트별: `.opencode/oh-my-opencode.json`

또한 compatibility layer가 다음 이름들을 인식합니다.

- `oh-my-openagent.json[c]`
- `oh-my-opencode.json[c]`

### 장점

- OpenCode를 "바로 일하는 에이전트 팀"처럼 쓰기 좋게 만들어줌
- 복잡한 레포, 멀티스택, 빌드 파이프라인에 강한 방향으로 설계됨
- 훅, MCP, LSP, 컨텍스트 관리가 기본 탑재라 설정 수고를 줄여줌
- Sisyphus, Prometheus, Atlas 같은 워크플로우가 강하게 설계돼 있음
- `doctor`로 설치/설정 점검이 가능함

### 단점 또는 주의점

- 본체가 아니라 서드파티 하네스라 학습량이 더 큼
- 모델/구독 조합에 따라 체감 품질이 많이 달라질 수 있음
- 이름 전환기라 `oh-my-opencode`와 `oh-my-openagent`가 혼재함
- 기본 동작이 더 공격적이고 자동화 지향적이라, 처음부터 올리면 오히려 복잡하게 느껴질 수 있음

## 3. 둘의 관계

OpenCode는 엔진이고, Oh My OpenCode는 그 엔진에 강한 워크플로우를 얹는 하네스라고 보는 편이 정확합니다.

같은 `opencode` CLI를 쓰더라도, Oh My OpenCode를 올리면 다음이 달라집니다.

- 기본 에이전트 경험
- 훅과 자동화
- MCP 기본값
- 멀티에이전트 분업
- 컨텍스트 관리
- 장기 실행/복구 흐름

즉 "대체재"라기보다 "본체 + 강화 레이어" 관계에 가깝습니다.

## 4. 비교표

| 항목 | OpenCode | Oh My OpenCode |
|---|---|---|
| 역할 | 본체 런타임 | OpenCode 확장 하네스 |
| 공식성 | 공식 | 서드파티 |
| 학습 난이도 | 낮음 | 중간 이상 |
| 시작 속도 | 빠름 | 더 많은 판단 필요 |
| VS Code 연동 | 단순 | OpenCode 위에서 그대로 활용 |
| 기본 에이전트 | build / plan | Sisyphus 중심의 다중 에이전트 |
| 훅 | 기본 구성 가능 | 20개 이상 내장 |
| MCP | 직접 구성 가능 | Context7, grep.app 기본값 강조 |
| 추천 사용자 | 처음 입문하는 사람 | 복잡한 코드베이스, 더 높은 자동화가 필요한 사람 |

## 5. 내가 추천하는 선택

### OpenCode만 먼저 쓰는 게 좋은 경우

- 처음 써보는 단계
- VS Code 통합 터미널에서 부담 없이 익히고 싶을 때
- 모델 연결, `/connect`, `/models`, `/init`, Plan/Build 전환 같은 본체 동작부터 익히고 싶을 때
- 자동화보다 "내가 직접 조절하는 감각"이 더 중요할 때

### Oh My OpenCode까지 올리는 게 좋은 경우

- 한 번에 끝까지 밀어붙이는 워크플로우가 필요할 때
- 장기 작업, 멀티에이전트, 문서 탐색, 병렬 처리, 세션 복구가 중요할 때
- monorepo, 하이브리드 프론트/백엔드, 빌드 파이프라인처럼 구조가 복잡할 때
- OpenCode 기본 사용이 이미 익숙하고 더 강한 하네스를 원할 때

## 6. 내 추천 결론

당신의 목적이 "업무 생산성 향상"이라면 다음 순서가 가장 좋습니다.

1. OpenCode 단독 사용으로 기본 감각 확보
2. 프로젝트 하나에서 `AGENTS.md` 생성과 질문/구현 플로우 경험
3. 부족한 점이 분명해질 때 Oh My OpenCode 추가

이 순서가 좋은 이유는 OpenCode의 기본 철학과 설정 체계를 모른 채 Oh My OpenCode부터 올리면, 무엇이 본체 기능이고 무엇이 하네스 기능인지 구분이 어려워지기 때문입니다.

## 7. 주의사항

### Claude 관련

OpenCode 공식 공급자 문서는 Anthropic 연결 시 브라우저 인증 기반 Claude Pro/Max 옵션을 안내하면서도, 별도의 플러그인으로 Claude Pro/Max를 OpenCode에 연결하는 방식은 Anthropic이 명시적으로 금지한다고 적고 있습니다. 또한 이런 플러그인은 OpenCode 1.3.0부터 기본 번들에서 제거됐다고 설명합니다.

따라서 Claude 계열을 사용할 때는 "공식적으로 어떤 인증 경로인지"를 항상 구분해서 보는 것이 좋습니다.

### 이름 혼재

Oh My OpenCode는 현재 다음이 공존합니다.

- 사이트 브랜딩: Oh My OpenCode
- 저장소명: oh-my-openagent
- 패키지/실행 이름: oh-my-opencode

실사용 시 혼동하기 쉬우므로, 설치와 설정 파일 이름을 문서 그대로 따라가는 편이 안전합니다.

## 8. 공식 자료

- OpenCode docs: https://opencode.ai/docs/
- OpenCode intro: https://opencode.ai/docs/
- OpenCode config: https://opencode.ai/docs/config
- OpenCode providers: https://opencode.ai/docs/providers
- OpenCode IDE docs: https://opencode.ai/docs/ide
- OpenCode GitHub: https://github.com/anomalyco/opencode
- Oh My OpenCode site: https://ohmyopencode.com/
- Oh My OpenCode features: https://ohmyopencode.com/features/
- Oh My OpenCode docs: https://ohmyopencode.com/documentation/
- Oh My OpenCode GitHub: https://github.com/code-yeongyu/oh-my-openagent
- Oh My OpenCode installation guide: https://raw.githubusercontent.com/code-yeongyu/oh-my-openagent/refs/heads/dev/docs/guide/installation.md
- Oh My OpenCode overview guide: https://raw.githubusercontent.com/code-yeongyu/oh-my-openagent/refs/heads/dev/docs/guide/overview.md
