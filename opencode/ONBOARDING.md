# OpenCode / Oh My OpenCode 온보딩 가이드

macOS + VS Code 기준으로, 실제로 바로 써볼 수 있게 최소 단계부터 정리한 가이드입니다.

## 추천 순서

1. OpenCode만 먼저 설치하고 하루 정도 써봅니다.
2. VS Code 연동, 모델 연결, `/init`, Plan/Build 전환에 익숙해집니다.
3. 더 강한 오케스트레이션이 필요하다고 느껴질 때 Oh My OpenCode를 올립니다.

## A. OpenCode만 먼저 시작하기

### 1. 설치

macOS에서는 공식 탭 설치가 가장 무난합니다.

```bash
brew install anomalyco/tap/opencode
```

확인:

```bash
opencode --version
```

### 2. VS Code 연동

공식 IDE 문서 기준으로 VS Code의 통합 터미널에서 `opencode`를 실행하면 확장이 자동 설치됩니다.

절차:

1. VS Code 열기
2. 통합 터미널 열기
3. 아래 실행

```bash
opencode
```

잘 안 되면 VS Code에서 `code` 명령이 PATH에 들어가 있어야 합니다.

- Command Palette 열기
- `Shell Command: Install 'code' command in PATH` 실행

### 3. 첫 공급자 연결

OpenCode는 공급자를 나중에 붙이는 구조입니다.

가장 쉬운 시작점:

- `OpenCode Zen`
  - 처음 사용자에게 공식 문서가 추천
  - OpenCode 팀이 검증한 모델 묶음
- `GitHub Copilot`
  - 이미 구독 중이면 기기 코드 로그인으로 비교적 쉽게 연결 가능
- `OpenAI`
  - API 키 기반으로 가장 익숙한 편

세션 안에서:

```text
/connect
```

그 다음:

```text
/models
```

로 사용할 모델을 선택합니다.

### 4. 프로젝트 초기화

작업할 저장소 루트에서:

```bash
cd /path/to/your/project
opencode
```

세션 안에서:

```text
/init
```

이 명령은 프로젝트를 분석하고 루트에 `AGENTS.md`를 생성합니다.

권장:

- `AGENTS.md`는 Git에 커밋
- 프로젝트 특화 규칙, 실행 명령, 함정, 주의사항을 여기에 축적

### 5. 첫 세션에서 해볼 것

#### 질문형 사용

```text
이 저장소 구조를 5분 안에 이해할 수 있게 설명해줘.
```

```text
인증 흐름이 어디서 시작되는지 관련 파일을 찾아서 요약해줘.
```

파일 참조가 필요하면 `@`로 파일을 찾습니다.

예:

```text
How is authentication handled in @src/auth.ts
```

#### 계획 후 구현

Plan 모드로 바꾸려면 `Tab` 키를 씁니다.

1. `Tab`으로 Plan 모드 전환
2. 아래처럼 요구사항 설명

```text
사용자가 삭제한 항목을 휴지통 화면에서 복원하거나 완전 삭제할 수 있게 만들고 싶어.
현재 삭제 로직과 리스트 화면 구조를 먼저 분석해서 계획부터 세워줘.
```

3. 계획을 검토하고 피드백
4. 다시 `Tab`으로 Build 모드 전환
5. 아래처럼 구현 지시

```text
좋아. 방금 계획대로 구현해줘.
```

#### 바로 구현

```text
/settings 경로에 인증이 빠져 있어.
@src/routes/notes.ts 쪽 인증 방식을 참고해서 같은 패턴으로 적용해줘.
```

### 6. 먼저 익히면 좋은 것

- `/connect`
- `/models`
- `/init`
- `Tab`으로 Plan/Build 전환
- `@파일경로` 참조
- VS Code 단축키
  - `Cmd+Esc`: OpenCode 빠른 실행
  - `Cmd+Shift+Esc`: 새 세션 시작

## B. OpenCode 설정 감 잡기

### 기본 위치

- 전역 설정: `~/.config/opencode/opencode.json`
- 프로젝트 설정: `<project>/opencode.json`
- 확장 디렉토리: `<project>/.opencode/`

### 최소 예시

```json
{
  "$schema": "https://opencode.ai/config.json",
  "autoupdate": true
}
```

프로젝트별로 모델이나 도구 권한을 얹고 싶으면 루트의 `opencode.json`에 추가합니다.

### 인증 정보 저장 위치

공식 provider 문서 기준:

```text
~/.local/share/opencode/auth.json
```

## C. Oh My OpenCode 올리기

OpenCode 기본 사용이 익숙해졌고, 다음이 필요하면 올릴 타이밍입니다.

- 더 강한 멀티에이전트
- 기본 내장 훅
- 기본 MCP
- 장기 실행/복구
- 복잡한 레포에서의 오케스트레이션

### 1. 설치

권장:

```bash
bunx oh-my-opencode install
```

대체:

```bash
npx oh-my-opencode install
```

설치 중 질문받는 항목은 대략 이런 종류입니다.

- Claude 사용 여부
- OpenAI 사용 여부
- Gemini 사용 여부
- GitHub Copilot 사용 여부
- OpenCode Zen 사용 여부

처음에는 가지고 있는 구독만 솔직하게 체크하면 됩니다.

### 2. 설치 후 확인

```bash
bunx oh-my-opencode doctor
```

이 명령으로 플러그인 등록, 설정, 모델 해석, 환경 상태를 점검합니다.

### 3. 이름 관련 꼭 알아둘 것

현재 과도기라 다음이 섞여 있습니다.

- 저장소명: `oh-my-openagent`
- 패키지명: `oh-my-opencode`
- 설정 파일: 기존 이름도 계속 인식

즉 설치 명령은 아직 `oh-my-opencode`를 쓰는 편이 맞습니다.

### 4. 설정 파일 위치

대표 위치:

- `~/.config/opencode/oh-my-opencode.json`
- `.opencode/oh-my-opencode.json`

공식 GitHub 가이드는 `oh-my-openagent.json[c]`와 기존 파일명을 모두 인식한다고 설명합니다.

### 5. 첫 사용 방식

#### 기본 오케스트레이터로 시작

```bash
opencode --agent sisyphus
```

#### 세션 안에서 바로 작업 시작

```text
ultrawork
```

또는 짧게:

```text
ulw
```

이 모드는 "그냥 끝까지 알아서 밀어붙이는" 스타일에 가깝습니다.

#### 계획 먼저 보고 싶을 때

- `Tab`으로 Prometheus 모드 진입
- 질문에 답하면서 계획 확정
- 이후:

```text
/start-work
```

로 Atlas가 실행을 맡는 흐름을 기대할 수 있습니다.

### 6. Oh My OpenCode에서 특히 좋은 상황

- monorepo
- 프론트/백/빌드 스크립트가 섞인 저장소
- 문서 탐색과 코드 탐색을 동시에 많이 하는 경우
- 하나의 모델만으로는 답답할 때
- 오래 걸리는 작업을 여러 에이전트로 나누고 싶을 때

## D. 내 추천 실사용 루트

### 1일차

OpenCode만 설치해서 아래만 해봅니다.

1. VS Code 통합 터미널에서 `opencode`
2. `/connect`
3. `/models`
4. `/init`
5. 질문형 2개
6. Plan -> Build 1회

### 2일차

같은 프로젝트나 다른 작은 프로젝트에서 OpenCode만으로 반나절 더 써봅니다.

이때 체크:

- 모델 선택을 내가 이해하고 있나
- Plan/Build 전환이 익숙한가
- `AGENTS.md`에 뭘 넣어야 하는지 감이 오나

### 3일차 이후

다음 중 2개 이상이 해당하면 Oh My OpenCode를 올립니다.

- 세션이 길어질수록 정리가 필요하다
- 여러 역할의 에이전트를 쓰고 싶다
- 자동 복구/자동 훅이 필요하다
- 문서 탐색과 코드 탐색을 더 구조화하고 싶다
- 단일 모델보다 멀티모델 운영이 더 맞다

## E. 내가 권하는 첫 과제

### OpenCode 첫 과제

```text
이 저장소를 읽고 핵심 디렉토리 5개와 각 역할을 설명해줘.
그다음 내가 앞으로 자주 수정할 파일 3개를 추천해줘.
```

### Oh My OpenCode 첫 과제

```text
ultrawork: 이 저장소의 문서 구조를 분석하고,
온보딩 문서를 개선하기 위한 작업 계획을 세운 뒤
가장 안전한 1개 개선안만 실제로 반영해줘.
```

## F. 주의사항

### Claude 관련

OpenCode 공식 provider 문서는 Claude Pro/Max 인증 옵션을 안내하면서도, 별도 플러그인으로 Claude Pro/Max를 OpenCode에 붙이는 방식은 Anthropic이 명시적으로 금지한다고 적고 있습니다.

따라서 Claude 계열을 붙일 때는 다음을 확인하는 편이 좋습니다.

- 지금 쓰는 방식이 공식 인증 흐름인지
- 서드파티 플러그인이 개입하는지
- 현재 약관과 정책에 맞는지

### VS Code 자동 설치가 안 될 때

- 통합 터미널에서 실행했는지 확인
- `code` 명령이 PATH에 있는지 확인
- 확장 설치 권한이 있는지 확인

## G. 공식 링크

- OpenCode intro: https://opencode.ai/docs/
- OpenCode config: https://opencode.ai/docs/config
- OpenCode providers: https://opencode.ai/docs/providers
- OpenCode IDE docs: https://opencode.ai/docs/ide
- OpenCode GitHub: https://github.com/anomalyco/opencode
- Oh My OpenCode docs: https://ohmyopencode.com/documentation/
- Oh My OpenCode features: https://ohmyopencode.com/features/
- Oh My OpenCode GitHub: https://github.com/code-yeongyu/oh-my-openagent
- Oh My OpenCode install guide: https://raw.githubusercontent.com/code-yeongyu/oh-my-openagent/refs/heads/dev/docs/guide/installation.md
