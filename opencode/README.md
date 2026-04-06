# OpenCode 조사 정리

2026-03-28 기준으로 공식 OpenCode 문서와 공식 저장소, 그리고 Oh My OpenCode 공식 사이트 및 공식 저장소를 바탕으로 정리한 메모입니다.

## 문서 구성

- `PROJECT-SURVEY.md`
  - OpenCode와 Oh My OpenCode의 개요, 핵심 기능, 차이점, 주의사항 정리
- `ONBOARDING.md`
  - macOS + VS Code 기준으로 실제 설치, 첫 설정, 첫 사용 흐름 정리

## 한눈에 결론

| 항목 | OpenCode | Oh My OpenCode |
|---|---|---|
| 성격 | 본체 런타임 | OpenCode 위에 올라가는 서드파티 하네스 |
| 공식성 | 공식 프로젝트 | OpenCode 공식 프로젝트는 아님 |
| 시작 난이도 | 낮음 | 중간 이상 |
| 장점 | 단순, 빠른 시작, 모델/공급자 범용성 | 다중 에이전트, 훅, MCP, LSP, 오케스트레이션 |
| 추천 시점 | 처음 입문할 때 | OpenCode 기본 흐름이 익숙해진 뒤 |
| 추천 사용자 | 가볍게 시작하려는 개인 개발자 | 복잡한 저장소, 멀티모델, 자동화가 필요한 사용자 |

## 추천 도입 순서

1. 먼저 OpenCode만 설치하고 2~3세션 써봅니다.
2. `/connect`, `/models`, `/init`, Plan/Build 전환, VS Code 연동에 익숙해집니다.
3. 그 다음 멀티에이전트, 훅, MCP, 장기 실행 워크플로우가 필요할 때 Oh My OpenCode를 올립니다.

## 내 사용 추천

당신처럼 문서화와 생산성 자산을 직접 쌓는 작업 방식에는 다음 순서가 가장 안정적입니다.

1. `OpenCode`로 기본 CLI 감각과 프로젝트 초기화 흐름을 익힙니다.
2. 실제 저장소 하나에서 `AGENTS.md`를 생성하고, 질문형 사용과 구현형 사용을 모두 경험합니다.
3. 익숙해지면 `Oh My OpenCode`를 올려서 Sisyphus, Librarian, Explore, Oracle 같은 에이전트와 훅 중심 워크플로우를 붙입니다.

## 공식 링크

- OpenCode docs: https://opencode.ai/docs/
- OpenCode GitHub: https://github.com/anomalyco/opencode
- Oh My OpenCode site: https://ohmyopencode.com/
- Oh My OpenCode GitHub: https://github.com/code-yeongyu/oh-my-openagent
