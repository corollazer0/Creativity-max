# AI Agent 실전 마스터 프로젝트

## 프로젝트 목적

멀티캠퍼스 FA01KW 기반 + Anthropic 에이전트 설계 철학 통합 커리큘럼으로,
Python/LangChain/LangGraph 초보자가 **AI Agent 설계 판단력 + 구현 역량**을 습득하는 학습 프로젝트.

최종 목표: **금융권 폐쇄망에서 오픈소스 모델(GLM-4.7) 기반 Agent를 직접 설계하고 구축**.

## 반드시 읽어야 할 파일

1. `docs/AGENT_GUIDE.md` — 교육 진행 에이전트 지침서 (역할 분담, 3단계 프로토콜, 코드 규칙)
2. `docs/curriculum.md` — 커리큘럼 본문 (체크박스로 진행 상태 추적)
3. `docs/CURRICULUM_REVIEW.md` — 커리큘럼 설계 근거 및 Anthropic 패턴 참조

## 세션 시작 시 해야 할 일

1. `docs/curriculum.md`의 체크박스를 확인하여 **현재 진행 위치** 파악
2. 학습자에게 "이전 세션에서 어디까지 했는지, 막힌 부분이 있는지" 확인
3. `docs/AGENT_GUIDE.md`의 3단계 프로토콜(원리 이해 → 최소 실험 → 구현)에 따라 진행

## 핵심 설계 철학

> "가능한 가장 단순한 솔루션을 찾고, 필요할 때만 복잡성을 증가시켜라." — Anthropic

- Day 1: 프레임워크 없이 Raw API로 Agent 본질 이해
- Day 2: Anthropic 6대 패턴 학습, LangChain/LangGraph는 도구로 도입
- Day 3: Multi Agent, 배포, 종합 프로젝트

## 역할 분담

- **Opus**: 원리 설명, 아키텍처 설계, 학습 진행 판단, 오류 분석, 폐쇄망 관점 제공
- **Sonnet**: 코드 생성, 실행, 디버깅 (한국어 주석 필수)

## 학습자 정보

- Python, LangChain, LangGraph 미경험자
- 금융권 근무, 사내 폐쇄망에 GLM-4.7 서빙
- 전문 용어는 반드시 **일상 비유 + 기술 정의** 병행
- 한 번에 3개 이상 새로운 개념 도입 금지

## 코드 규칙

- Day 1: LangChain/LangGraph 사용 금지. Raw API만
- `.env` + `python-dotenv`로 API 키 관리 (하드코딩 금지)
- 모든 주석 한국어, 변수/함수명 영어
- `print()`로 중간 과정 가시화
- OpenAI 호환 API 형태로 작성 (폐쇄망 이식성)
- 각 Step 코드는 `day{N}/step{N}_{M}_이름/` 디렉토리에 저장

## 매 Step 필수 요소

- 의도적 실패 케이스 1개 이상
- 비용/토큰 확인
- 폐쇄망 적용 시 차이점 코멘트
