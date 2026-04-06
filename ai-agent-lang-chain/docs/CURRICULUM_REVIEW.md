# AI Agent 커리큘럼 — 전문가 리뷰 및 대안 설계

> 작성 관점: Anthropic AI Agent 설계 핵심 리드 엔지니어
> 비교 대상: 멀티캠퍼스 FA01KW "LLM 마스터 학습 커리큘럼 : Agent"
> 작성일: 2026-04-06

---

## Part 1. 멀티캠퍼스 커리큘럼 객관적 평가

### 총평: B+ (양호하나 구조적 한계 있음)

이 커리큘럼은 2026년 AI Agent 기술 지형을 **표면적으로 잘 반영**했습니다.
MCP, LangGraph, A2A, Multi Agent, 성능 평가 — 키워드는 정확합니다.

그러나 Anthropic이 공식 발표한 에이전트 설계 철학과 대조하면,
**근본적인 설계 방향에서 차이**가 있습니다.

---

### 잘한 점 (Keep)

| 항목 | 평가 |
|------|------|
| MCP를 Day 1에 배치 | 2026년 사실상 표준 프로토콜. 시기적절 |
| Human-in-the-Loop 포함 | 대부분 강좌가 무시하는 프로덕션 필수 요소 |
| 성능 평가 섹션 | Agent 품질 관리의 핵심. 포함한 것 자체가 차별화 |
| Deep Research Agent 프로젝트 | 실용적이고 포트폴리오로 가치 있는 완성물 |
| LangGraph 디자인 패턴 | Fan-in/out, Map-Reduce 등 실무 패턴 커버 |

### 구조적 문제점 (Fix)

#### 문제 1: 프레임워크 먼저, 원리 나중

```
[멀티캠퍼스 접근]
  LangChain API 사용법 → Tool Calling → ReAct Agent → MCP
  "LangChain으로 이렇게 하면 됩니다"

[Anthropic 권장 접근]
  LLM API 직접 호출 → Tool Calling 원리 → 패턴 이해 → 필요시 프레임워크
  "왜 이것이 필요한지 먼저, 프레임워크는 도구일 뿐"
```

Anthropic 공식 입장 (Building Effective Agents, 2024.12):
> **"LLM API를 직접 사용하는 것부터 시작하라. 대부분의 패턴은 몇 줄의 코드로 구현 가능하다.
> 프레임워크를 사용하더라도 내부 코드를 반드시 이해하라."**

멀티캠퍼스 커리큘럼은 Step 1-2부터 바로 LangChain을 도입합니다.
학습자는 LangChain의 추상화 뒤에 숨은 실제 동작을 모른 채 프레임워크에 종속됩니다.

#### 문제 2: Workflow vs Agent 구분 부재

Anthropic은 에이전틱 시스템을 명확히 둘로 나눕니다:

| 구분 | Workflow | Agent |
|------|----------|-------|
| 제어 흐름 | 개발자가 사전 정의 | LLM이 동적 결정 |
| 예측 가능성 | 높음 | 낮음 |
| 적합한 경우 | 표준화된 프로세스 | 복잡한 판단이 필요한 개방형 문제 |

> **대부분의 실용적 문제는 Workflow로 해결 가능하며, 진정한 Agent가 필요한 경우는 제한적이다.**

멀티캠퍼스 커리큘럼은 모든 것을 "Agent"로 부르며 이 구분을 가르치지 않습니다.
학습자가 단순 Workflow로 충분한 문제에 과잉 설계된 Agent를 만들 위험이 있습니다.

#### 문제 3: Anthropic의 6대 패턴 누락

Anthropic이 정의한 에이전틱 디자인 패턴:

```
1. Prompt Chaining     — 순차적 LLM 호출 체인
2. Routing             — 입력 분류 → 전문 핸들러 분기
3. Parallelization     — 병렬 실행 (Sectioning / Voting)
4. Orchestrator-Workers — 중앙 LLM이 동적으로 작업 분배
5. Evaluator-Optimizer — 생성 → 평가 → 개선 루프
6. Autonomous Agent    — 환경 피드백 기반 자율 도구 사용
```

멀티캠퍼스 커리큘럼은 Fan-in/Fan-out, Map-Reduce 등 LangGraph 구현 패턴은 다루지만,
그 위의 **설계 사고(Design Thinking) 레벨 패턴**은 체계적으로 가르치지 않습니다.
LangGraph는 이 패턴들을 구현하는 **도구**일 뿐인데, 도구 사용법이 패턴 자체를 대체하고 있습니다.

#### 문제 4: 실패와 비용에 대한 현실 인식 부족

- Agent의 **실패 모드** (무한 루프, 잘못된 Tool 선택, 환각) 체계적 학습 없음
- **비용 관리** 전혀 없음 — 실무에서 Agent 비용은 예상의 5~10배
- **보안 취약점** 언급 없음 — LangChain/LangGraph에 경로 탐색, SQL 인젝션 취약점 보고됨 (2026.03)
- Anthropic: "에이전트는 지연시간과 비용을 성능과 교환하는 것이므로 **신중히 판단** 필요"

#### 문제 5: LangChain/LangGraph 과도한 의존

2025~2026년 개발자 커뮤니티 트렌드:

- LangChain에서 **이탈하는 개발자 증가** — "인지 가능한 이점 없이 코드 복잡성만 증가"
- 네이티브 SDK(OpenAI/Anthropic) + vanilla Python으로 전환 시 **40% 성능 향상** 보고
- LangChain의 기본 검색 작업에 **2GB RAM 소비** 보고
- 잦은 breaking changes와 부실한 마이그레이션 가이드

멀티캠퍼스 커리큘럼은 Day 1~3 전체가 LangChain/LangGraph 중심입니다.
학습자가 "AI Agent = LangChain"이라고 착각할 위험이 있습니다.

---

### 점수표

| 평가 항목 | 점수 | 비고 |
|-----------|------|------|
| 기술 트렌드 반영 | 8/10 | MCP, A2A, LangGraph 포함 |
| 설계 사고 교육 | 4/10 | 프레임워크 사용법 > 패턴 사고 |
| 초보자 접근성 | 5/10 | 3일에 너무 많은 내용 |
| 실무 적용성 | 6/10 | Happy Path 중심, 실패/비용 부족 |
| Anthropic 철학 부합도 | 5/10 | "단순성 우선" 원칙과 반대 방향 |
| 프로덕션 준비도 | 4/10 | 보안, 에러 처리, 비용 관리 부족 |
| **종합** | **5.3/10** | 입문용으로 양호, 실무 적용에는 보강 필요 |

---

## Part 2. 내가 처음부터 설계했을 커리큘럼

### 설계 철학

Anthropic의 핵심 원칙을 그대로 따릅니다:

> **"가능한 가장 단순한 솔루션을 찾고, 필요할 때만 복잡성을 증가시켜라."**

```
[복잡성 계층 — 아래에서 위로 학습]

  Level 4: 자율 Agent        ← 정말 필요할 때만
  Level 3: Multi Agent       ← 단일로 안 될 때만
  Level 2: Workflow 패턴     ← 대부분의 실무 문제는 여기서 해결
  Level 1: 증강된 LLM        ← 검색 + 도구 + 메모리
  Level 0: Raw LLM API 호출  ← 모든 것의 기초
```

각 레벨에서 **한계를 직접 체감**한 후에야 다음 레벨로 올라갑니다.
"왜 더 복잡한 것이 필요한가"를 스스로 느끼게 하는 구조입니다.

---

### Day 1: 기초 — LLM API부터 첫 번째 Agent까지

#### Step 0. 환경 세팅 (30분)

```
Python venv, API 키(.env), 첫 API 호출 테스트
— 프레임워크 없이 requests + anthropic SDK만 설치
```

#### Step 1-1. Raw LLM API 이해 (1시간)

**목표**: 프레임워크 없이 LLM이 어떻게 동작하는지 체감

```python
# 이것이 AI Agent의 가장 기본 단위입니다
import anthropic
client = anthropic.Anthropic()
response = client.messages.create(
    model="claude-sonnet-4-20250514",
    max_tokens=1024,
    messages=[{"role": "user", "content": "서울 날씨 알려줘"}]
)
```

학습 내용:
- 토큰, 온도, 시스템 프롬프트가 출력에 미치는 영향 **직접 실험**
- 컨텍스트 윈도우의 물리적 한계 체감
- 비용 구조 이해 (입력 토큰 vs 출력 토큰 가격)
- **핵심 깨달음**: LLM은 "똑똑한 텍스트 완성기"일 뿐, 스스로 행동하지 않는다

#### Step 1-2. Tool Use — LLM에 손발 달아주기 (1.5시간)

**목표**: Tool Calling의 내부 동작을 프레임워크 없이 이해

```python
# 프레임워크 없이 Tool Calling을 직접 구현
response = client.messages.create(
    model="claude-sonnet-4-20250514",
    tools=[{
        "name": "get_weather",
        "description": "현재 날씨를 조회합니다",
        "input_schema": {"type": "object", "properties": {"city": {"type": "string"}}}
    }],
    messages=[{"role": "user", "content": "서울 날씨 알려줘"}]
)
# response.content에서 tool_use 블록을 직접 확인
# → LLM은 "get_weather를 호출해달라"고 요청할 뿐, 직접 실행하지 않는다
```

학습 내용:
- LLM 응답의 tool_use JSON을 직접 까보기
- Tool 설명(description)이 성능에 미치는 영향 실험
- "LLM은 실행하지 않는다, 요청할 뿐이다" — 가장 중요한 개념
- Tool 스키마 설계가 Agent 성능의 50%를 결정한다
- **의도적 실패**: 모호한 Tool description을 주면 LLM이 잘못된 도구를 선택하는 모습 관찰

#### Step 1-3. Agent Loop — 최초의 Agent 직접 구현 (1.5시간)

**목표**: 프레임워크 없이 Agent 루프를 직접 만들어 "Agent가 뭔지" 본질적으로 이해

```python
# Agent = while 루프 + LLM + Tool 실행
while True:
    response = call_llm(messages, tools)
    if response.stop_reason == "end_turn":
        break  # 작업 완료
    if response.stop_reason == "tool_use":
        result = execute_tool(response.tool_call)  # 사람이 만든 코드가 실행
        messages.append(tool_result)  # 결과를 다시 LLM에 전달
        continue  # LLM이 다음 판단
```

학습 내용:
- Agent의 본질: **while 루프 + LLM 판단 + Tool 실행**. 그 이상도 이하도 아님
- ReAct 패턴의 원리 — Reasoning → Action → Observation이 이 루프 그 자체
- 무한 루프 방지: max_iterations 설정의 필요성
- **의도적 실패**: max_iterations 없이 돌려서 Agent가 루프에 빠지는 경험
- **핵심 깨달음**: 모든 Agent 프레임워크는 이 루프를 예쁘게 포장한 것

#### Step 1-4. Context Engineering (1시간)

**목표**: 프롬프트 엔지니어링을 넘어선 Context Engineering 이해

학습 내용:
- Context Engineering = LLM에 넣는 **모든 정보의 설계**
  - System Prompt, 대화 이력, Tool 결과, 검색 결과, 예시, 제약조건
- System Prompt 변형 실험 — 같은 Agent에 다른 지시를 주면 행동이 어떻게 바뀌는가
- Tool description의 품질이 Agent 행동에 미치는 영향
- Anthropic의 Tool 설계 원칙:
  - 포맷은 모델이 자연스럽게 접했을 형태와 가깝게
  - 절대 경로 사용, 예시와 엣지케이스 문서화
  - Tool description에 프롬프트 엔지니어링 수준의 노력 투자

#### Step 1-5. Workflow vs Agent — 핵심 판단 기준 (1시간)

**목표**: "언제 Agent이고, 언제 Workflow인가" 판단력 확보

```
Workflow: 코드가 흐름을 결정한다 (if/else, 고정 파이프라인)
Agent:    LLM이 흐름을 결정한다 (동적 판단, 자율 도구 선택)
```

학습 내용:
- 같은 문제를 Workflow와 Agent 두 가지로 구현하여 비교
- 대부분의 실무 문제는 **Workflow로 충분하다** — Anthropic 공식 입장
- Agent가 적합한 경우: 입력이 예측 불가능하고 복잡한 판단이 필요할 때
- 복잡성 비용: Agent는 지연시간, API 비용, 디버깅 난이도를 모두 증가시킨다

#### Step 1-6. MCP — LLM의 USB 포트 (1.5시간)

**목표**: MCP가 해결하는 문제를 이해하고, 직접 MCP 서버를 만들 수 있다

학습 내용:
- MCP가 해결하는 문제: N개 LLM × M개 도구 = N×M 통합 → MCP로 N+M으로 축소
- MCP 아키텍처: Host → Client → Server
- LangChain Tool vs MCP의 근본 차이
  - Tool: 앱 내부에서만 사용 가능한 함수 정의
  - MCP: 어떤 앱에서든 연결 가능한 표준 프로토콜
- 전송 방식: stdio vs SSE vs Streamable-HTTP
- **실습**: 나만의 MCP 서버 구축 (Streamable-HTTP)
- **실습**: 공개 MCP 서버를 Agent에 연결

---

### Day 2: 패턴 — Anthropic 6대 패턴으로 실전 설계

#### Step 2-1. 패턴 1 — Prompt Chaining (1시간)

**목표**: 가장 단순한 멀티스텝 구조 이해

```
[입력] → [LLM 1: 분석] → [검증] → [LLM 2: 생성] → [출력]
```

학습 내용:
- 작업을 순차 단계로 분해하는 설계 사고
- 중간에 검증 게이트(gate)를 넣어 품질 보장
- **실습**: 문서 요약 → 요약 검증 → 최종 정제 체인
- **여기서 LangChain 첫 도입** — Chain이 이 패턴을 얼마나 편하게 만드는지 체감

#### Step 2-2. 패턴 2 — Routing (1시간)

**목표**: 입력에 따라 다른 전문 처리로 분기

```
[입력] → [분류 LLM] → ┬─ [고객 불만 처리]
                       ├─ [기술 지원 처리]
                       └─ [일반 문의 처리]
```

학습 내용:
- 라우팅의 핵심: 분류 정확도가 전체 시스템 성능을 결정
- 모델 라우팅: 쉬운 질문은 Haiku, 어려운 질문은 Opus → 비용 최적화
- **실습**: 질문 유형 분류 → 전문 핸들러 분기 Agent

#### Step 2-3. 패턴 3 — Parallelization (1시간)

**목표**: 병렬 처리로 속도와 품질을 동시에 확보

학습 내용:
- Sectioning: 독립 작업을 동시 처리 (예: 가드레일 + 응답 생성)
- Voting: 같은 작업을 여러 번 → 다양한 관점 확보 (예: 코드 리뷰)
- **실습**: 문서를 3개 관점에서 동시 분석 → 결과 통합
- **여기서 LangGraph 첫 도입** — 병렬 노드 실행이 왜 그래프 구조가 필요한지 체감

#### Step 2-4. 패턴 4 — Orchestrator-Workers (1시간)

**목표**: 동적 작업 분배의 설계

```
[오케스트레이터 LLM]
  ├─ "이 입력은 3개 하위 작업으로 나눠야 해"
  ├─ [워커 1: 데이터 수집]
  ├─ [워커 2: 분석]
  └─ [워커 3: 시각화]
  → 결과 종합
```

학습 내용:
- Parallelization과의 차이: 하위 작업이 **사전 정의가 아닌 동적 결정**
- 오케스트레이터의 품질이 전체 시스템을 좌우
- **실습**: 리서치 주제 → 오케스트레이터가 하위 질문 생성 → 워커가 각각 조사 → 통합

#### Step 2-5. 패턴 5 — Evaluator-Optimizer (1시간)

**목표**: 자기 개선 루프 구현

```
[생성 LLM] → [출력] → [평가 LLM] → "70점, 이유: ..." → [생성 LLM 재시도] → ...
```

학습 내용:
- 평가 기준의 명확한 정의가 핵심
- 반복 횟수 제한 (무한 개선 루프 방지)
- **실습**: 코드 생성 → 자동 평가 → 개선 → 재평가 루프

#### Step 2-6. RAG — Agent에 지식을 주는 법 (1.5시간)

**목표**: 검색 증강 생성의 원리와 Corrective RAG

학습 내용:
- RAG 기본: Retrieve → Augment → Generate
- Vector DB (ChromaDB/FAISS) 기초
- Corrective RAG: 검색 결과 품질 판단 → 부적합 시 웹 검색 보정
- Multi-Source: 벡터DB + 웹검색 + 구조화 데이터
- **실습**: PDF 문서 Q&A Agent + 검색 실패 시 자동 보정

#### Step 2-7. Memory & Human-in-the-Loop (1.5시간)

**목표**: Agent의 기억과 안전장치

학습 내용:
- 메모리: 단기(대화 컨텍스트) vs 장기(영속 저장)
- Checkpointer로 상태 저장/복원
- HITL: 위험한 행동에 사람 승인 삽입
- **실습**: 대화 기억 + 이메일 발송 전 승인 Agent

---

### Day 3: 통합 — Multi Agent, 배포, 프로젝트

#### Step 3-1. 패턴 6 — Autonomous Agent (1시간)

**목표**: 자율 Agent의 가능성과 위험 동시 이해

학습 내용:
- 자율 Agent의 요구사항: 신뢰할 수 있는 도구, 피드백 루프, 정지 조건
- 에러 누적 문제 — 10단계 Agent에서 각 단계 95% 정확도 → 전체 60% 정확도
- 비용 폭발 — 한 번 실행에 수천 원~수만 원
- **실습**: 간단한 자율 Agent 만들고 비용/정확도 측정

#### Step 3-2. Multi Agent 설계 (1.5시간)

**목표**: 단일 Agent의 한계를 체감하고, Multi Agent의 적절한 사용법 학습

```
[Supervisor]
  ├─ [Researcher Agent] — 정보 수집
  ├─ [Analyst Agent]    — 분석/판단
  └─ [Writer Agent]     — 보고서 작성
```

학습 내용:
- 왜 Multi Agent인가 — 컨텍스트 폭발, 역할 혼동 해결
- 패턴: Supervisor, Hierarchical, Peer-to-Peer
- Context 최적화 — 각 Agent에 필요한 정보만 전달
- Multi Agent가 과잉인 경우 판단
- **실습**: LangGraph Supervisor + 2 Worker Agent

#### Step 3-3. Agent 평가 — 실패를 통한 학습 (1시간)

**목표**: Agent를 체계적으로 평가하고 개선하는 능력

학습 내용:
- Agent 평가가 어려운 이유: 비결정적 출력, 다단계 실행
- 메트릭: 정확도, Tool 선택 적합성, 응답 시간, 비용
- 평가 데이터셋 구성법
- **실습**: 의도적 실패 케이스 생성 → 분석 → 개선

#### Step 3-4. 배포와 현실 (1시간)

**목표**: 로컬에서 작동하는 Agent를 서비스로 만드는 현실

학습 내용:
- LangSmith / LangGraph Cloud 배포
- 대안: FastAPI + Docker
- API 키 관리, 비용 상한, 동시 접속, 타임아웃
- 보안: LangChain/LangGraph 알려진 취약점 (경로 탐색, SQL 인젝션)
- 오픈소스 모델로 교체하는 방법과 트레이드오프

#### Step 3-5. 최신 프레임워크 비교 (30분)

학습 내용:
- LangGraph vs CrewAI vs AutoGen vs Dify
- A2A (Agent-to-Agent Protocol)
- 프레임워크 선택 기준

#### Step 3-6. [종합 프로젝트] Deep Research Agent (2.5시간)

```
Phase 1: 설계 — Anthropic 패턴으로 아키텍처 설계
  └─ "이 문제에 어떤 패턴 조합이 적합한가?" 부터 시작
  └─ Routing + Orchestrator-Workers + Evaluator-Optimizer 조합

Phase 2: 구현 — LangGraph로 워크플로우 구현
  └─ MCP 서버 연결 (웹 검색, 파일 시스템)
  └─ Multi Agent 구조 (리서처 + 분석가 + 편집자)

Phase 3: 검증 — 평가 파이프라인 + 실패 분석
  └─ 비용 측정, 성능 메트릭
  └─ 개선 사이클 1회 이상

Phase 4: 회고 — 전체 과정에서 배운 것 정리
```

---

## Part 3. 두 커리큘럼 비교

### 구조 비교

| 관점 | 멀티캠퍼스 | 내 설계 |
|------|-----------|---------|
| **출발점** | LangChain API (프레임워크 먼저) | Raw LLM API (원리 먼저) |
| **프레임워크 도입 시점** | Day 1 Step 2 (10:00) | Day 2 Step 1 (09:00) |
| **설계 패턴** | LangGraph 구현 패턴 (Fan-in/out) | Anthropic 6대 설계 패턴 |
| **Workflow vs Agent 구분** | 없음 | Day 1에 명시적으로 학습 |
| **실패 학습** | Day 3 성능 평가에서 간접적 | 매 Step마다 의도적 실패 실험 |
| **비용 관리** | 없음 | Day 1부터 매 실습 비용 확인 |
| **보안** | 없음 | Day 3 배포에서 취약점 교육 |
| **최종 목표** | LangGraph Agent 구현 능력 | Agent 설계 판단력 + 구현 능력 |

### 철학 비교

```
[멀티캠퍼스]
"LangChain/LangGraph로 Agent를 만드는 방법을 가르친다"
→ How 중심 (어떻게 만드는가)

[내 설계]
"언제 Agent가 필요하고, 어떤 패턴으로 설계하며, 프레임워크는 도구로 사용한다"
→ Why + When + How (왜 필요한가 → 언제 쓰는가 → 어떻게 만드는가)
```

### 학습자 경험 비교

```
[멀티캠퍼스 학습자의 여정]
"LangChain으로 ReAct Agent 만들었다" → "LangGraph 패턴 알겠다" → "배포했다"
→ 다른 프레임워크 만나면? → 처음부터 다시 배워야 함

[내 설계 학습자의 여정]
"Agent가 while 루프라는 걸 알았다" → "6가지 설계 패턴을 이해했다"
→ "LangGraph는 이 패턴을 편하게 구현하는 도구구나"
→ 다른 프레임워크 만나면? → 패턴은 같으니 도구만 바꾸면 됨
```

---

## Part 4. 최종 권장안

### 두 커리큘럼을 병합한 최적 구조

멀티캠퍼스 커리큘럼의 **콘텐츠 범위**와 내 설계의 **학습 구조**를 결합합니다:

```
[Day 1] 기초 — 원리부터 첫 Agent까지 (프레임워크 없이)
  ├─ Raw API → Tool Calling → Agent Loop → Context Engineering
  ├─ Workflow vs Agent 구분
  └─ MCP 이해 및 구축

[Day 2] 패턴 — Anthropic 6대 패턴 + LangGraph 도입
  ├─ Prompt Chaining (→ 여기서 LangChain 첫 도입)
  ├─ Routing, Parallelization (→ 여기서 LangGraph 첫 도입)
  ├─ Orchestrator-Workers, Evaluator-Optimizer
  └─ RAG + Memory + HITL

[Day 3] 통합 — Multi Agent, 평가, 배포, 프로젝트
  ├─ Autonomous Agent 가능성과 위험
  ├─ Multi Agent 설계 (LangGraph)
  ├─ 평가/배포/보안
  └─ Deep Research Agent 프로젝트
```

이 구조의 장점:
1. **원리 먼저**: 프레임워크에 종속되지 않는 근본적 이해
2. **점진적 복잡성**: 단순 → 복잡, 한계 체감 후 다음 단계
3. **패턴 사고**: 도구가 아닌 설계 패턴 레벨에서 사고
4. **실무 현실**: 실패, 비용, 보안을 처음부터 인식
5. **프레임워크 유연성**: LangGraph를 배우되, 대체 가능한 도구로 인식

---

## 출처

- [Building Effective AI Agents — Anthropic 공식 블로그 (2024.12)](https://www.anthropic.com/research/building-effective-agents)
- [Anthropic Agents Cookbook (GitHub)](https://github.com/anthropics/anthropic-cookbook/tree/main/patterns/agents)
- [LangGraph + Claude Agent SDK Guide (2026.03)](https://www.mager.co/blog/2026-03-07-langgraph-claude-agent-sdk-ultimate-guide/)
- [LangChain/LangGraph Limitations (2025)](https://community.latenode.com/t/current-limitations-of-langchain-and-langgraph-frameworks-in-2025/30994)
- [LangChain/LangGraph Security Flaws (2026.03)](https://thehackernews.com/2026/03/langchain-langgraph-flaws-expose-files.html)
