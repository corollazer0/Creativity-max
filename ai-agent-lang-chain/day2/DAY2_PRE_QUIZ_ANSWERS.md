# Day 2 사전 수준 조사 퀴즈 답안지

---

## Day 1 핵심 복습 (1~10)

| # | 정답 | 핵심 해설 |
|---|------|----------|
| Q1 | **B** | 도구 실행 → 결과를 messages에 추가 → 다시 LLM에게. 이것이 Agent 루프의 핵심 |
| Q2 | **C** | "짧게 한 단어"는 오히려 모호. 구체적이고 예시를 포함해야 LLM이 정확히 선택 |
| Q3 | **B** | Workflow=코드가 결정, Agent=LLM이 결정. 가장 근본적인 차이 |
| Q4 | **C** | 예시 질문: role="user", 예시 답변: role="model" |
| Q5 | **B** | MCP = 도구를 한 번 만들면 어떤 모델/앱이든 재사용. 모델과 도구의 분리 |
| Q6 | **B** | "항상 도구만 호출해"라는 시스템 프롬프트 → 텍스트 응답(break 조건)에 안 도달 |
| Q7 | **B** | "금지+대안+면책조항" 조합이 가장 효과적. 약한 제약은 LLM이 무시 가능 |
| Q8 | **B** | 시스템 프롬프트가 역할과 행동 규칙을 정의. Context의 핵심 요소 |
| Q9 | **C** | stdio = 표준 입출력 = 네트워크 불필요 = 폐쇄망에서도 동작 |
| Q10 | **B** | 프레임워크 없이 본질을 이해 → 어떤 프레임워크든 도구로 활용 가능 |

### 채점 기준 (Q1~Q10)

| 점수 | 평가 |
|------|------|
| 9~10 | Day 1 완벽. Day 2 바로 진행 |
| 7~8 | 양호. 틀린 부분만 NOTE.md 복습 |
| 5~6 | Day 1 실습 코드를 다시 직접 실행해볼 것 |
| 4 이하 | Day 1 전체 복습 권장 |

---

## Day 2 개념 사전 탐색 (11~20)

| # | 정답 | 해설 |
|---|------|------|
| Q11 | **B** | Prompt Chaining = 순차적 LLM 호출 연결. "요약 → 검증 → 정제" 같은 파이프라인 |
| Q12 | **B** | Routing = 입력을 분류하여 전문 핸들러로 분기. 고객 문의 유형별 처리 등 |
| Q13 | **B** | Sectioning = 다른 독립 작업 동시에, Voting = 같은 작업을 여러 번 (다양한 관점) |
| Q14 | **B** | Chain = LLM 호출/처리 단계를 순서대로 연결한 파이프라인. LangChain의 핵심 개념 |
| Q15 | **B** | State = 그래프 노드 간 공유 데이터. Agent의 "현재 상태"를 담는 그릇 |
| Q16 | **B** | RAG = Retrieve(검색) → Augment(증강) → Generate(생성) |
| Q17 | **B** | Vector DB = 텍스트를 벡터로 변환하여 "의미적 유사도" 검색 가능하게 저장 |
| Q18 | **B** | 금융에서 HITL = 위험한 행동 전 사람 승인 필수 (컴플라이언스, 규제 요구사항) |
| Q19 | **B** | Evaluator-Optimizer = 생성 → 평가 → 피드백 → 재생성 루프 (자기 개선) |
| Q20 | **C** | LangChain은 패턴을 편하게 구현하는 "도구". 패턴 자체가 핵심이지 프레임워크가 핵심 아님 |

### 채점 기준 (Q11~Q20)

| 점수 | 의미 | Day 2 학습 조절 |
|------|------|----------------|
| 8~10 | 이미 개념을 알고 있음 | 원리 설명 간략히, 실습 중심으로 빠르게 진행 |
| 5~7 | 부분적으로 알고 있음 | 표준 페이스로 진행 |
| 3~4 | 대부분 처음 접함 | 원리 설명을 더 상세히, 비유를 더 많이 활용 |
| 0~2 | 전부 처음 접함 | 각 Step에서 Phase 1(원리)에 더 시간을 투자 |

**모르는 게 정상입니다.** 이 점수는 Day 2의 설명 깊이를 조절하기 위한 것이지, 평가가 아닙니다.

---

## 틀린 문제 복습 가이드

### Day 1 복습 (Q1~Q10)

| 문제 | 관련 Step | 복습 파일 |
|------|----------|----------|
| Q1, Q6 | Step 1-3 Agent Loop | `day1/step1_3_agent_loop/NOTE.md` |
| Q2 | Step 1-2 Tool Use | `day1/step1_2_tool_use/NOTE.md` |
| Q3 | Step 1-5 Workflow vs Agent | `day1/step1_5_workflow_vs_agent/NOTE.md` |
| Q4, Q7, Q8 | Step 1-4 Context Engineering | `day1/step1_4_context_engineering/NOTE.md` |
| Q5, Q9 | Step 1-6 MCP | `day1/step1_6_mcp/NOTE.md` |
| Q10 | 전체 | `docs/CURRICULUM_REVIEW.md` |

### Day 2 사전 개념 (Q11~Q20)

| 문제 | Day 2 학습 Step |
|------|----------------|
| Q11 | Step 2-1 Prompt Chaining |
| Q12 | Step 2-2 Routing |
| Q13 | Step 2-3 Parallelization |
| Q14 | Step 2-1 LangChain 도입 |
| Q15 | Step 2-3 LangGraph 도입 |
| Q16, Q17 | Step 2-6 RAG |
| Q18 | Step 2-7 Human-in-the-Loop |
| Q19 | Step 2-5 Evaluator-Optimizer |
| Q20 | 전체 설계 철학 |
