# Day 2 사전 수준 조사 퀴즈 (20문항)

> Day 1에서 배운 내용을 기반으로, Day 2 진입 전 준비 상태를 점검합니다.
> Day 1 핵심 복습 (1~10) + Day 2 개념 사전 탐색 (11~20)

---

## Day 1 핵심 복습 (1~10)

**Q1.** Agent 루프에서 LLM이 텍스트 대신 function_call을 반환했다. 다음에 해야 할 일은?
- A) 루프를 종료한다
- B) 해당 도구를 실행하고, 결과를 messages에 추가한 후 다시 LLM에게 보낸다
- C) 에러로 처리한다
- D) 사용자에게 function_call JSON을 보여준다

**Q2.** 다음 중 "좋은 Tool description"의 조건이 아닌 것은?
- A) 구체적으로 무엇을 하는지 설명
- B) 입력 예시 포함
- C) 가능한 짧게 한 단어로
- D) 엣지케이스와 제한사항 명시

**Q3.** Workflow와 Agent의 차이를 한 문장으로 표현하면?
- A) Workflow는 느리고 Agent는 빠르다
- B) Workflow는 코드가 흐름을 결정하고, Agent는 LLM이 흐름을 결정한다
- C) Workflow는 도구를 못 쓰고, Agent는 도구를 쓴다
- D) Workflow는 비싸고 Agent는 저렴하다

**Q4.** Few-shot 예시를 대화 이력에 넣을 때, 예시 답변의 role은?
- A) "user"
- B) "system"
- C) "model"
- D) "example"

**Q5.** MCP의 핵심 가치를 한 마디로 요약하면?
- A) 성능 향상
- B) 도구와 모델의 분리 및 재사용
- C) 비용 절감
- D) 보안 강화

**Q6.** Agent가 무한 루프에 빠지는 원인으로 가장 흔한 것은?
- A) API 키가 만료됨
- B) LLM이 항상 도구 호출만 하고 텍스트 응답을 하지 않는 시스템 프롬프트
- C) 인터넷 연결 끊김
- D) Python 버전이 낮음

**Q7.** 금융권에서 "주가 예측 금지" 제약을 LLM에 적용할 때 가장 효과적인 방법은?
- A) "주가 예측하지 마세요"
- B) "금지 사항 + 대신 해야 할 행동(리스크 요인 분석) + 면책 조항"
- C) temperature를 0으로 설정
- D) 도구를 제공하지 않는다

**Q8.** Context Engineering의 7가지 구성 요소 중, Agent의 "행동 규칙"을 정의하는 것은?
- A) 대화 이력
- B) 시스템 프롬프트
- C) 도구 실행 결과
- D) Few-shot 예시

**Q9.** 폐쇄망에서 MCP 서버를 실행할 때 가장 적합한 전송 방식은?
- A) SSE (Server-Sent Events)
- B) Streamable-HTTP
- C) stdio (표준 입출력)
- D) WebSocket

**Q10.** Day 1에서 LangChain을 사용하지 않은 이유는?
- A) LangChain이 Gemini를 지원하지 않아서
- B) Agent의 본질(while 루프 + LLM + Tool)을 프레임워크 없이 이해해야 종속되지 않으므로
- C) LangChain이 유료여서
- D) 설치가 어려워서

---

## Day 2 개념 사전 탐색 (11~20)

> 아래 문제는 Day 2에서 배울 내용입니다. 모르는 게 정상입니다.
> "얼마나 알고 있는지"를 측정하여 학습 깊이를 조절하기 위한 문제입니다.

**Q11.** "Prompt Chaining"이란 무엇일까? (추측해보세요)
- A) 프롬프트를 암호화하는 기술
- B) 여러 LLM 호출을 순차적으로 연결하여, 이전 출력이 다음 입력이 되는 구조
- C) 하나의 프롬프트를 여러 모델에 동시에 보내는 것
- D) 프롬프트를 블록체인에 저장하는 것

**Q12.** "Routing 패턴"이 필요한 상황은?
- A) 모든 질문을 같은 방식으로 처리할 때
- B) 질문 유형에 따라 다른 전문 처리(핸들러)로 분기해야 할 때
- C) 답변을 여러 번 반복할 때
- D) LLM 없이 규칙만으로 처리할 때

**Q13.** "Parallelization"에서 Sectioning과 Voting의 차이는?
- A) Sectioning은 순차 처리, Voting은 병렬 처리
- B) Sectioning은 다른 작업을 동시에, Voting은 같은 작업을 여러 번 동시에
- C) 둘 다 같은 의미
- D) Sectioning은 입력 분할, Voting은 출력 분할

**Q14.** LangChain의 "Chain"이란 무엇일까?
- A) 블록체인의 체인
- B) 여러 LLM 호출/처리 단계를 순서대로 연결한 파이프라인
- C) 데이터베이스 연결
- D) 보안 인증 체인

**Q15.** LangGraph에서 "State"란 무엇일까?
- A) 미국의 주(state)
- B) 그래프의 노드 간 공유되는 데이터 (Agent의 현재 상태/기억)
- C) 프로그램의 에러 상태
- D) API의 응답 상태 코드

**Q16.** RAG(Retrieval Augmented Generation)의 3단계는?
- A) Read → Analyze → Generate
- B) Retrieve → Augment → Generate
- C) Request → Answer → Grade
- D) Rank → Aggregate → Group

**Q17.** Vector DB(벡터 데이터베이스)는 무엇을 저장하는가?
- A) SQL 테이블
- B) 텍스트를 숫자 벡터(임베딩)로 변환하여 "의미적 유사도" 검색이 가능하게 저장
- C) 이미지 파일
- D) API 키

**Q18.** Human-in-the-Loop(HITL)이 금융권에서 필수인 이유는?
- A) LLM이 느려서
- B) 위험한 행동(송금, 계약 등) 전에 사람의 승인이 필요하므로 (컴플라이언스)
- C) 비용을 줄이기 위해
- D) LLM이 한국어를 못해서

**Q19.** "Evaluator-Optimizer" 패턴이란?
- A) 코드를 컴파일하는 패턴
- B) LLM이 생성한 결과를 다른 LLM이 평가하고, 피드백을 반영하여 재생성하는 루프
- C) 데이터베이스를 최적화하는 패턴
- D) API 비용을 최적화하는 패턴

**Q20.** Day 2에서 LangChain/LangGraph를 "도구"로 도입한다는 의미는?
- A) LangChain이 모든 것을 해결해준다
- B) LangChain 없이는 Agent를 만들 수 없다
- C) Day 1에서 배운 패턴을 더 편하게 구현하기 위한 도구이며, 패턴 자체가 핵심이지 프레임워크가 핵심이 아니다
- D) LangChain을 배우는 것이 Day 2의 목표이다
