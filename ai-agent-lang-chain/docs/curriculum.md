# AI Agent 실전 마스터 커리큘럼

> 멀티캠퍼스 FA01KW 기반 + Anthropic 에이전트 설계 철학 통합
> 초보자 맞춤 — 원리 이해 → 최소 실험 → 구현 3단계 학습법
> 금융권 폐쇄망(오픈소스 모델) 실전 적용을 최종 목표로 설계

---

## 이 과정의 목적

~~Agent를 코딩할 수 있다~~

> **Agent를 설계하고, AI에게 올바른 지시를 내리고, 결과를 판단할 수 있다.**
> **폐쇄망 오픈소스 모델(GLM-4.7 등) 환경에서 직접 Agent를 구축할 수 있다.**

### 왜 배우는가

Claude Code 같은 도구가 Agent를 즉시 만들어주는 시대입니다.
그럼에도 이 과정이 필요한 이유:

```
"만들어줘"로 되는 것     → Agent 코드 생성
"만들어줘"로 안 되는 것  → 왜 이 Agent가 실패하는지 판단
                         → 비용이 폭발할 때 구조를 바꾸는 결정
                         → 사내 폐쇄망에서 약한 모델로 직접 구축
                         → 금융 컴플라이언스에 맞는 설계 판단
```

모델이 약할수록 설계 역량이 더 중요합니다.
Claude는 설계가 나빠도 모델 성능이 커버하지만,
GLM-4.7은 설계가 나쁘면 바로 실패합니다.

---

## 학습 완료 후 달성 역량

### 만들 수 있는 것들

| 프로젝트 유형 | 구체적 예시 | 폐쇄망 적용 |
|--------------|------------|------------|
| 자동 리서치 Agent | 주제 입력 → 검색 → 요약 → 보고서 자동 생성 | 사내 문서 기반 리서치 |
| 사내 문서 Q&A Agent | PDF/노션/위키 RAG 연결, 지식 기반 질의응답 | GLM-4.7 + 사내 규정 DB |
| 데이터 분석 Agent | 자연어 → SQL/Python → 실행 → 차트 | 금융 데이터 분석 자동화 |
| 컴플라이언스 검토 Agent | 규정 DB + 승인 워크플로우 | HITL + 감사 로그 필수 |
| 커스텀 MCP 서버 | 자사 API/DB를 LLM에 연결 | 사내 시스템 연결 표준화 |

### 기술 역량

- **Agent 설계 판단력** — 6대 패턴 중 어떤 것을, 언제, 왜 사용하는가
- **Workflow vs Agent 구분** — 대부분의 문제는 Workflow로 충분하다는 판단력
- **Raw API Agent 구현** — 프레임워크 없이 Agent 본질을 직접 구현
- **LangChain / LangGraph** — 복잡한 워크플로우를 편하게 구현하는 도구로 활용
- **MCP** — 외부 도구/데이터를 LLM에 연결하는 표준 프로토콜
- **오픈소스 모델 맞춤 설계** — 약한 모델에서의 정밀한 Context Engineering
- **Agent 평가** — 성능 메트릭, 실패 분석, 비용 관리

### 커리어 관점

- LLM Agent 설계자로서 포트폴리오 확보 (Deep Research Agent 완성)
- 폐쇄망 환경에서 오픈소스 모델 기반 Agent 직접 구축 가능
- AI 기반 업무 자동화 프로젝트를 기획하고 설계 판단 가능
- Agent 성능 평가/개선 사이클을 운영할 수 있는 엔지니어링 역량

---

## 설계 철학

Anthropic 공식 원칙:

> **"가능한 가장 단순한 솔루션을 찾고, 필요할 때만 복잡성을 증가시켜라."**

```
[복잡성 계층 — 아래에서 위로 학습, 한계를 체감한 후 다음 단계]

  Level 4: 자율 Agent        ← 정말 필요할 때만
  Level 3: Multi Agent       ← 단일로 안 될 때만
  Level 2: Workflow 패턴     ← 대부분의 실무 문제는 여기서 해결
  Level 1: 증강된 LLM        ← 검색 + 도구 + 메모리
  Level 0: Raw LLM API 호출  ← 모든 것의 기초 (Day 1 전체)
```

---

## Day 1: 기초 — Raw API부터 첫 번째 Agent까지

> Day 1의 핵심: **프레임워크 없이** Agent의 본질을 이해한다.
> 모든 코드를 anthropic/openai SDK만으로 작성한다.

### Step 0. 환경 세팅 (30분)

- [x] Python 3.11+ 설치 확인 (3.12.1)
- [x] 프로젝트 venv 생성 및 활성화
- [x] 기본 패키지 설치 (google-genai, python-dotenv, mcp)
- [x] `.env` 파일 생성 및 API 키 설정 (Google Gemini API)
- [x] `.gitignore`에 `.env` 추가
- [x] 첫 LLM API 호출 테스트 (Hello World)

**주의**: Day 1에서는 LangChain/LangGraph를 설치하지 않습니다. 의도적입니다.

---

### Step 1-1. Raw LLM API 이해 (1시간)

**목표**: 프레임워크 없이 LLM이 어떻게 동작하는지 체감

**학습 내용**:
- [x] LLM의 본질 — "똑똑한 텍스트 완성기", 스스로 행동하지 않는다
- [x] 토큰, 온도, 시스템 프롬프트가 출력에 미치는 영향 직접 실험
- [x] 컨텍스트 윈도우의 물리적 한계 체감
- [x] 비용 구조 — 입력 토큰 vs 출력 토큰 가격, 모델별 비교
- [x] 폐쇄망 관점: 오픈소스 모델(GLM-4.7)은 OpenAI 호환 API로 동일하게 호출

**실습**: 같은 질문을 온도 0 vs 1로, 시스템 프롬프트 유무로 비교 실험

---

### Step 1-2. Tool Use — LLM에 손발 달아주기 (1.5시간)

**목표**: Tool Calling의 내부 동작을 프레임워크 없이 이해

**학습 내용**:
- [x] LLM 응답의 tool_use JSON을 직접 까보기
- [x] 핵심 개념: "LLM은 실행하지 않는다, 도구 호출을 요청할 뿐이다"
- [x] Tool 설명(description)이 성능에 미치는 영향 — 같은 도구, 다른 description으로 실험
- [x] Tool 스키마 설계가 Agent 성능의 50%를 결정한다
- [x] 폐쇄망 관점: 오픈소스 모델의 Tool Calling 지원 수준은 모델마다 다름. 미지원 시 프롬프트로 시뮬레이션하는 방법

**의도적 실패**: 모호한 Tool description → LLM이 잘못된 도구 선택하는 모습 관찰

**실습**: 계산기 + 날씨 API Tool을 정의하고 LLM이 선택하는 과정 관찰

---

### Step 1-3. Agent Loop — 최초의 Agent 직접 구현 (1.5시간)

**목표**: 프레임워크 없이 Agent 루프를 직접 만들어 본질적으로 이해

**학습 내용**:
- [x] Agent의 본질: **while 루프 + LLM 판단 + Tool 실행**
- [x] ReAct 패턴: Reasoning → Action → Observation이 이 루프 그 자체
- [x] 무한 루프 방지: max_iterations의 필요성
- [x] 모든 Agent 프레임워크는 이 루프를 예쁘게 포장한 것
- [x] 폐쇄망 관점: 이 루프는 어떤 모델, 어떤 환경에서든 동일하게 적용

**의도적 실패**: max_iterations 없이 → Agent 무한 루프 체험

**실습**: 30줄 이내의 완전한 Agent 직접 구현 (웹 검색 도구 연결)

---

### Step 1-4. Context Engineering (1시간)

**목표**: 프롬프트 엔지니어링을 넘어선 Context Engineering

**학습 내용**:
- [x] Context Engineering = LLM에 넣는 모든 정보의 설계
  - System Prompt, 대화 이력, Tool 결과, 검색 결과, 예시, 제약조건
- [x] System Prompt 변형 → 같은 Agent의 행동이 어떻게 바뀌는가
- [x] Anthropic Tool 설계 원칙:
  - 포맷은 모델이 자연스럽게 접했을 형태와 가깝게
  - 절대 경로 사용, 예시/엣지케이스 문서화
  - Tool description에 프롬프트 엔지니어링 수준의 노력
- [x] 폐쇄망 관점: 약한 모델일수록 Context 설계가 결정적. 한 글자 차이로 결과가 달라짐

**실습**: 같은 Agent에 다른 System Prompt + Tool description → 결과 비교

---

### Step 1-5. Workflow vs Agent — 핵심 판단 기준 (1시간)

**목표**: "언제 Agent이고, 언제 Workflow인가" 판단력 확보

**학습 내용**:
- [x] Workflow: 코드가 흐름을 결정 (if/else, 고정 파이프라인)
- [x] Agent: LLM이 흐름을 결정 (동적 판단, 자율 도구 선택)
- [x] Anthropic 공식 입장: 대부분의 실무 문제는 Workflow로 충분
- [x] Agent가 적합한 경우: 입력이 예측 불가능하고 복잡한 판단이 필요할 때
- [x] 복잡성 비용: Agent는 지연시간, API 비용, 디버깅 난이도를 모두 증가시킨다
- [x] 폐쇄망 관점: 약한 모델에서는 Workflow가 더 안정적. Agent는 강한 모델에서 빛남

**실습**: 같은 문제를 Workflow와 Agent 두 가지로 구현 → 비교

---

### Step 1-6. MCP — LLM의 USB 포트 (1.5시간)

**목표**: MCP가 해결하는 문제를 이해하고, 직접 MCP 서버를 구축

**학습 내용**:
- [x] MCP가 해결하는 문제: N개 LLM × M개 도구 = N×M → MCP로 N+M 축소
- [x] MCP 아키텍처: Host → Client → Server
- [x] MCP의 3가지 기능: Tools, Resources, Prompts
- [x] LangChain Tool vs MCP의 근본 차이
  - Tool: 앱 내부에서만 사용 가능한 함수 정의
  - MCP: 어떤 앱에서든 연결 가능한 표준 프로토콜
- [x] 전송 방식: stdio vs SSE vs Streamable-HTTP
- [x] 폐쇄망 관점: MCP는 모델과 무관한 표준. GLM-4.7에도 연결 가능. 사내 시스템 연결의 표준화 수단

**실습 1**: 동일한 기능을 LangChain Tool vs MCP로 비교 구현
**실습 2**: 나만의 MCP 서버 구축 (Streamable-HTTP) → Agent에서 호출

---

## Day 2: 패턴 — Anthropic 6대 패턴으로 실전 설계

> Day 2의 핵심: Anthropic이 정의한 6대 에이전틱 디자인 패턴을 체계적으로 학습한다.
> LangChain/LangGraph는 이 패턴을 편하게 구현하는 **도구**로서 여기서 첫 도입한다.

### Step 2-1. 패턴 1 — Prompt Chaining + LangChain 첫 도입 (1시간)

**목표**: 가장 단순한 멀티스텝 구조 + "왜 프레임워크가 편한지" 체감

**학습 내용**:
- [ ] Prompt Chaining: 작업을 순차 단계로 분해, 각 LLM 호출이 이전 출력 처리
- [ ] 중간에 검증 게이트(gate)를 넣어 품질 보장
- [ ] 적합한 경우: 고정된 하위 작업으로 분해 가능하고, 정확도가 중요할 때
- [ ] **여기서 LangChain 첫 도입**: Chain이 이 패턴을 얼마나 편하게 만드는지 체감
- [ ] LangChain의 핵심 추상화: Model, Prompt, Chain, OutputParser

**실습**: 문서 요약 → 요약 검증 → 최종 정제 (raw API → LangChain Chain 비교)

---

### Step 2-2. 패턴 2 — Routing (1시간)

**목표**: 입력 분류 → 전문 핸들러 분기

**학습 내용**:
- [ ] Routing: 입력을 분류하여 전문화된 핸들러로 전달
- [ ] 분류 정확도가 전체 시스템 성능을 결정
- [ ] 모델 라우팅: 쉬운 질문은 저렴한 모델, 어려운 질문은 강한 모델 → 비용 최적화
- [ ] 적합한 경우: 다양한 입력 유형에 전문 처리가 필요할 때
- [ ] 폐쇄망 관점: GLM-4.7 내에서도 복잡도별 다른 프롬프트 전략 적용 가능

**실습**: 질문 유형별 라우팅 Agent (검색/계산/코드생성 분기)

---

### Step 2-3. 패턴 3 — Parallelization + LangGraph 첫 도입 (1시간)

**목표**: 병렬 처리 + "왜 그래프 구조가 필요한지" 체감

**학습 내용**:
- [ ] Sectioning: 독립 작업을 동시 처리 (예: 가드레일 + 응답 생성)
- [ ] Voting: 같은 작업을 여러 번 → 다양한 관점 확보
- [ ] **여기서 LangGraph 첫 도입**: 병렬 노드 실행이 왜 그래프 구조가 필요한지 체감
- [ ] State Machine(상태 머신) 개념: 노드, 엣지, 상태
- [ ] LangSmith 연결: 추적(Trace), 디버깅, 모니터링

**실습**: 문서를 3개 관점에서 동시 분석 → 결과 통합 (LangGraph)

---

### Step 2-4. 패턴 4 — Orchestrator-Workers (1시간)

**목표**: 동적 작업 분배의 설계

**학습 내용**:
- [ ] 오케스트레이터 LLM이 입력에 따라 하위 작업을 동적으로 결정
- [ ] Parallelization과의 차이: 하위 작업이 사전 정의가 아닌 동적
- [ ] 오케스트레이터의 품질이 전체 시스템을 좌우
- [ ] 적합한 경우: 사전에 필요한 단계를 알 수 없는 개방형 문제
- [ ] 폐쇄망 관점: 약한 모델에서 오케스트레이터 역할은 도전적. 서브태스크를 제한하는 전략 필요

**실습**: 리서치 주제 → 오케스트레이터가 하위 질문 생성 → 워커 조사 → 통합

---

### Step 2-5. 패턴 5 — Evaluator-Optimizer (1시간)

**목표**: 자기 개선 루프 구현

**학습 내용**:
- [ ] 생성 LLM → 평가 LLM → 피드백 → 재생성 루프
- [ ] 평가 기준의 명확한 정의가 핵심
- [ ] 반복 횟수 제한 (무한 개선 루프 방지)
- [ ] 적합한 경우: 명확한 평가 기준 존재, 반복 개선이 의미있는 품질 향상을 가져올 때
- [ ] 폐쇄망 관점: 오픈소스 모델에서 특히 유용. 모델이 약한 만큼 자기 교정 루프가 필수적

**실습**: 코드 생성 → 자동 평가 → 개선 → 재평가 루프

---

### Step 2-6. RAG — Agent에 지식을 주는 법 (1.5시간)

**목표**: 검색 증강 생성의 원리와 Corrective RAG

**학습 내용**:
- [ ] RAG 기본: Retrieve → Augment → Generate
- [ ] Vector DB (ChromaDB/FAISS) 기초
- [ ] Corrective RAG: 검색 결과 품질 판단 → 부적합 시 보정
- [ ] Multi-Source: 벡터DB + 웹검색 + 구조화 데이터
- [ ] 단일 Agent의 한계를 여기서 먼저 체감
- [ ] 폐쇄망 관점: 사내 문서 RAG는 가장 실용적인 첫 프로젝트. 임베딩 모델도 오픈소스 사용

**실습**: PDF 문서 Q&A Agent + 검색 실패 시 자동 보정 (Corrective RAG)

---

### Step 2-7. Memory & Human-in-the-Loop (1.5시간)

**목표**: Agent의 기억과 안전장치

**학습 내용**:
- [ ] 메모리 유형: 단기(대화 컨텍스트) vs 장기(영속 저장)
- [ ] LangGraph Checkpointer: 상태 저장과 복원
- [ ] Memory를 MCP Tool로 구현하면 얻는 이점
- [ ] HITL이 필수인 이유: Agent가 위험한 행동을 할 때 사람이 승인
- [ ] LangGraph의 interrupt/resume 메커니즘
- [ ] 폐쇄망 관점: 금융권에서 HITL은 선택이 아닌 필수. 컴플라이언스 감사 로그도 함께 설계

**실습**: 대화 기억 Agent + 이메일 발송 전 사람 승인 단계 구현

---

## Day 3: 통합 — Multi Agent, 배포, 프로젝트

> Day 3의 핵심: 실전 통합과 프로덕션 현실을 마주한다.

### Step 3-1. 패턴 6 — Autonomous Agent (1시간)

**목표**: 자율 Agent의 가능성과 위험을 동시에 이해

**학습 내용**:
- [ ] 자율 Agent의 요구사항: 신뢰할 수 있는 도구, 피드백 루프, 정지 조건
- [ ] 에러 누적: 10단계 Agent, 각 95% 정확도 → 전체 60% 정확도
- [ ] 비용 폭발: 한 번 실행에 수천 원~수만 원 가능
- [ ] 샌드박스 환경에서의 테스트 및 가드레일 필수
- [ ] 폐쇄망 관점: 오픈소스 모델의 자율 Agent는 더 위험. 단계수를 줄이고 Workflow 비중을 높여야

**실습**: 간단한 자율 Agent 만들고 비용/정확도 측정

---

### Step 3-2. Multi Agent 설계 (1.5시간)

**목표**: 단일 Agent 한계 체감 → Multi Agent의 적절한 사용법

**학습 내용**:
- [ ] 왜 Multi Agent인가: 컨텍스트 폭발, 역할 혼동 해결
- [ ] 패턴: Supervisor, Hierarchical, Peer-to-Peer
- [ ] Agent 간 메시지 전달과 상태 공유 설계
- [ ] Context 최적화: 각 Agent에 필요한 정보만 전달
- [ ] Multi Agent가 과잉인 경우 판단 기준
- [ ] 폐쇄망 관점: 약한 모델에서 Multi Agent는 에러 누적 위험 증가. 최소 Agent 수 원칙

**실습**: LangGraph Supervisor + Worker Agent 2개 (리서치 + 작성)

---

### Step 3-3. Agent 평가 — 실패를 통한 학습 (1시간)

**목표**: Agent를 체계적으로 평가하고 개선하는 능력

**학습 내용**:
- [ ] Agent 평가가 어려운 이유: 비결정적 출력, 다단계 실행
- [ ] 메트릭: 정확도, Tool 선택 적합성, 응답 시간, 비용
- [ ] 평가 데이터셋 구성법: 입력/기대출력/판정기준
- [ ] LangSmith를 이용한 모니터링 및 분석
- [ ] 의도적 실패 케이스 생성 → 분석 → 개선

**실습**: 평가 데이터셋 구성 → 자동 평가 파이프라인 → 실패 분석

---

### Step 3-4. 배포, 보안, 오픈소스 모델 (1.5시간)

**목표**: Agent를 서비스로 만드는 현실과 폐쇄망 적용

**학습 내용**:
- [ ] LangSmith / LangGraph Cloud 배포
- [ ] 대안 배포: FastAPI + Docker
- [ ] API 키 관리, 비용 상한, 동시 접속, 타임아웃
- [ ] 보안 취약점: LangChain/LangGraph 알려진 취약점 (경로 탐색, SQL 인젝션)
- [ ] 오픈소스 모델로 교체: HuggingFace 모델 선택 기준, Tool Calling 지원 현황
- [ ] 상용 API vs 오픈소스의 트레이드오프 (비용, 성능, 프라이버시)
- [ ] 폐쇄망 적용: GLM-4.7 맞춤 Tool Calling 구현, vLLM/TGI 서빙 환경에서의 Agent 구성

**실습**: 오픈소스 모델로 기존 Agent 교체 → 성능 차이 비교

---

### Step 3-5. 최신 프레임워크 비교 (30분)

**학습 내용**:
- [ ] LangGraph vs CrewAI vs AutoGen vs Dify 비교
- [ ] A2A (Agent-to-Agent Protocol) — Google의 에이전트 간 통신
- [ ] 프레임워크 선택 기준: 프로젝트 규모, 모델 역량, 배포 환경

---

### Step 3-6. [종합 프로젝트] Deep Research Agent (2.5시간)

**완성물**: 주제 입력 → 검색 → 분석 → 보고서 자동 생성 Agent

```
Phase 1 (설계) — Anthropic 패턴으로 아키텍처 설계
  └─ "이 문제에 어떤 패턴 조합이 적합한가?" 부터 시작
  └─ Routing + Orchestrator-Workers + Evaluator-Optimizer 조합 설계
  └─ 사용할 LLM 모델 + MCP 서버 선정

Phase 2 (구현) — LangGraph로 워크플로우 구현
  └─ MCP 서버 연결 (웹 검색, 파일 시스템)
  └─ Multi Agent 구조 (리서처 + 분석가 + 편집자)

Phase 3 (검증) — 평가 파이프라인 + 실패 분석
  └─ 비용 측정, 성능 메트릭
  └─ 의도적 실패 케이스 → 개선 사이클 1회 이상

Phase 4 (회고)
  └─ 전체 과정에서 배운 것 정리
  └─ 폐쇄망 적용 시 무엇을 바꿔야 하는가
  └─ 다음 단계 계획
```

---

## 보강 포인트 요약

| 영역 | 내용 |
|------|------|
| **원리 먼저** | Day 1 전체를 프레임워크 없이 진행. 프레임워크는 Day 2에 도구로 도입 |
| **패턴 사고** | LangGraph 구현 패턴이 아닌 Anthropic 6대 설계 패턴 중심 |
| **Workflow vs Agent** | 대부분의 문제는 Workflow로 충분하다는 판단력 |
| **실패 학습** | 매 Step마다 의도적 실패 실험으로 디버깅 역량 |
| **비용 인식** | Day 1부터 매 실습 비용 확인 |
| **보안** | 알려진 취약점, 프롬프트 인젝션 방어 |
| **폐쇄망 적용** | 매 Step마다 오픈소스 모델/폐쇄망 관점 병행 기술 |

---

## 다음 단계 추천 (과정 완료 후)

| 방향 | 구체적 액션 |
|------|------------|
| 폐쇄망 실전 | GLM-4.7 + 사내 DB로 문서 Q&A Agent 구축 |
| 프로덕션 심화 | FastAPI + Docker로 Agent 서비스화, 감사 로그 |
| 도메인 특화 | 금융 컴플라이언스 Agent, 리스크 분석 Agent |
| 프레임워크 확장 | CrewAI, AutoGen 등 다른 Multi Agent 프레임워크 |
| 오픈소스 기여 | LangChain/LangGraph 오픈소스 기여 |
