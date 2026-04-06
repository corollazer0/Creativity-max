# Day 1 학습 점검 퀴즈 (50문항)

> 기본 문제 (1~25): 핵심 개념 확인
> 심화 문제 (26~50): 응용 및 실무 판단력

---

## 기본 문제 (1~25)

### Step 1-1: Raw LLM API

**Q1.** LLM은 내부적으로 어떤 작업을 수행하는가?
- A) 인터넷에서 정보를 검색한다
- B) 앞의 텍스트를 보고 다음에 올 텍스트를 확률적으로 예측한다
- C) 데이터베이스에서 정답을 조회한다
- D) 규칙 기반으로 답변을 생성한다

**Q2.** "토큰"이란 무엇인가?
- A) API 인증을 위한 비밀 키
- B) LLM이 텍스트를 처리하는 최소 단위
- C) LLM의 학습 데이터 수
- D) API 요청의 고유 식별자

**Q3.** temperature=0으로 설정하면 어떤 결과가 나오는가?
- A) 응답이 매우 길어진다
- B) 같은 질문에 항상 같은(또는 거의 같은) 답변이 나온다
- C) 응답이 항상 한 단어로 나온다
- D) API 비용이 줄어든다

**Q4.** temperature를 너무 높게 설정하면(예: 2.0) 어떤 일이 발생할 수 있는가?
- A) 응답 속도가 빨라진다
- B) 항상 더 정확한 답변이 나온다
- C) 응답이 None으로 올 수 있다 (생성 실패)
- D) 비용이 줄어든다

**Q5.** System Prompt의 역할은 무엇인가?
- A) API 키를 인증한다
- B) LLM에게 역할과 행동 규칙을 미리 알려준다
- C) 출력 토큰 수를 제한한다
- D) LLM의 학습 데이터를 변경한다

**Q6.** LLM에게 "서울 날씨 알려줘"라고 하면 실제로 일어나는 일은?
- A) LLM이 기상청 API를 호출한다
- B) LLM이 인터넷을 검색한다
- C) 학습 데이터에서 "이런 질문 뒤에 올 법한 텍스트"를 생성한다
- D) LLM이 날씨 센서를 조회한다

**Q7.** Agent 개발에서 보통 temperature를 몇으로 설정하는가?
- A) 0 (예측 가능한 행동이 중요하므로)
- B) 0.5 (적당한 창의성)
- C) 1.0 (최대한 다양하게)
- D) 2.0 (극도의 창의성)

**Q8.** 컨텍스트 윈도우란 무엇인가?
- A) LLM의 화면 크기
- B) LLM이 한 번에 읽을 수 있는 텍스트의 최대 크기
- C) API 요청의 제한 시간
- D) 대화 기록의 저장 용량

---

### Step 1-2: Tool Use

**Q9.** Tool Calling에서 LLM이 하는 일은?
- A) 도구를 직접 실행한다
- B) 도구 호출을 JSON으로 "요청"한다
- C) 도구의 소스 코드를 생성한다
- D) 도구의 결과를 예측한다

**Q10.** Tool Calling에서 도구를 실제로 실행하는 것은?
- A) LLM 서버 (Google/OpenAI)
- B) 우리가 만든 코드 (Python 프로그램)
- C) 운영체제
- D) 웹 브라우저

**Q11.** FunctionDeclaration의 역할은?
- A) 실제 함수를 정의한다
- B) LLM에게 보여주는 "도구 설명서(스키마)"를 정의한다
- C) API 키를 등록한다
- D) 함수의 실행 환경을 설정한다

**Q12.** Tool description이 모호하면 어떤 일이 발생하는가?
- A) LLM이 더 창의적인 답변을 한다
- B) LLM이 도구를 아예 안 쓰거나 잘못된 도구를 선택한다
- C) API 오류가 발생한다
- D) 비용이 증가한다

**Q13.** "Tool description이 Agent 성능의 50%를 결정한다"는 말의 의미는?
- A) 코드의 절반을 description이 차지한다
- B) description의 품질이 LLM의 도구 선택 정확도를 좌우한다
- C) description이 없으면 Agent가 50%만 동작한다
- D) 도구의 실행 시간이 50% 줄어든다

**Q14.** 3개의 도구(calculator, get_weather, translate)가 있을 때, LLM이 "도쿄 날씨 어때?"에 어떤 도구를 선택하는 근거는?
- A) 도구의 이름
- B) 도구의 description과 입력 질문의 의미를 매칭
- C) 도구의 정의 순서 (첫 번째 도구)
- D) 랜덤 선택

---

### Step 1-3: Agent Loop

**Q15.** Agent의 본질적 구조는?
- A) 복잡한 신경망
- B) while 루프 + LLM 판단 + Tool 실행
- C) 데이터베이스 쿼리
- D) 규칙 기반 엔진

**Q16.** Agent 루프에서 LLM이 텍스트 응답을 반환하면 무슨 의미인가?
- A) 오류가 발생했다
- B) 작업이 완료되어 최종 답변을 제공한다
- C) 더 많은 도구가 필요하다
- D) 루프를 처음부터 다시 시작한다

**Q17.** "123+456의 결과에 10을 곱하면?"에서 Agent는 몇 회 루프를 도는가?
- A) 1회 (한 번에 계산)
- B) 2회 (덧셈 → 곱셈)
- C) 3회 (덧셈 → 곱셈 → 최종 답변)
- D) 계산할 수 없다

**Q18.** max_iterations 안전장치가 없으면 어떤 위험이 있는가?
- A) 프로그램이 즉시 종료된다
- B) Agent가 무한 루프에 빠져 토큰을 무한히 소비한다
- C) LLM이 더 정확한 답변을 한다
- D) 도구 실행 속도가 빨라진다

**Q19.** Agent 루프에서 도구 실행 결과를 messages에 추가하는 이유는?
- A) 로그를 남기기 위해
- B) LLM은 도구를 실행하지 않으므로 결과를 알려줘야 다음 판단이 가능하다
- C) API 요청 형식이 그렇게 요구한다
- D) 대화 이력을 저장하기 위해

---

### Step 1-4: Context Engineering

**Q20.** Context Engineering과 프롬프트 엔지니어링의 차이는?
- A) 같은 것이다
- B) 프롬프트 엔지니어링은 질문 설계, Context Engineering은 LLM에 넣는 모든 정보 설계
- C) Context Engineering이 더 쉽다
- D) 프롬프트 엔지니어링이 더 포괄적이다

**Q21.** Few-shot이 Zero-shot보다 효과적인 이유는?
- A) API 비용이 더 저렴하다
- B) 예시를 보여주면 LLM이 그 패턴을 따라하므로 출력 형식이 일관된다
- C) 실행 속도가 빠르다
- D) 토큰을 적게 사용한다

**Q22.** "하지 마세요"(약한 제약)보다 효과적인 제약 방식은?
- A) 더 큰 글씨로 쓴다
- B) "금지 + 대신 이렇게 해"를 함께 지시한다
- C) 여러 번 반복한다
- D) 영어로 쓴다

---

### Step 1-5: Workflow vs Agent

**Q23.** Workflow와 Agent의 근본적 차이는?
- A) Workflow가 더 비싸다
- B) Workflow는 코드가 흐름을 결정, Agent는 LLM이 흐름을 결정
- C) Agent가 더 간단하다
- D) Workflow는 도구를 사용할 수 없다

**Q24.** "대출 심사 서류 분류"에 Workflow가 적합한 이유는?
- A) 비용이 저렴해서
- B) 서류 유형이 정해져 있고, 분류 규칙이 고정이고, 일관된 결과가 필수이므로
- C) LLM을 사용하지 않으므로
- D) 처리 속도가 빨라서

---

### Step 1-6: MCP

**Q25.** MCP가 해결하는 핵심 문제는?
- A) LLM의 성능을 높인다
- B) N개 LLM × M개 도구 = N×M 연결 문제를 N+M으로 줄인다
- C) API 비용을 줄인다
- D) 보안을 강화한다

---

## 심화 문제 (26~50)

### 응용 판단 (설계 역량)

**Q26.** 금융권에서 "고객 포트폴리오 리밸런싱 추천" Agent를 만든다면, temperature를 얼마로 설정해야 하는가? 그 이유는?
- A) 0 — 금융 추천은 일관성과 예측 가능성이 생명이므로
- B) 0.7 — 약간의 창의성이 필요하므로
- C) 1.5 — 다양한 추천을 제공해야 하므로
- D) temperature는 중요하지 않다

**Q27.** 다음 중 Tool description으로 가장 적절한 것은?
- A) "데이터를 가져옵니다"
- B) "정보를 조회합니다"
- C) "주식 종목 코드(예: AAPL, 005930)를 입력하면 현재 실시간 가격과 등락률을 반환합니다"
- D) "주식 관련 기능"

**Q28.** Agent가 3단계 작업을 수행할 때(검색→분석→보고서), 비용은 단일 LLM 호출의 약 몇 배인가?
- A) 1배 (동일)
- B) 3배 이상 (매 루프마다 전체 대화 이력을 다시 보내므로)
- C) 0.5배 (분할하면 더 효율적)
- D) 정확히 3배

**Q29.** GLM-4.7(약한 모델)에서 Agent를 만들 때 가장 중요한 것은?
- A) 프레임워크를 사용한다
- B) Tool description을 더 정밀하게 작성하고, Few-shot 예시를 적극 활용한다
- C) temperature를 높인다
- D) 루프 횟수를 늘린다

**Q30.** 다음 시나리오에서 Workflow vs Agent 중 적합한 것은?
"매일 아침 환율을 조회하여 정해진 형식의 리포트를 생성한다"
- A) Agent — 환율이 매일 바뀌므로
- B) Workflow — 조회→포맷팅 순서가 고정이고, 일관된 형식이 필요하므로
- C) 둘 다 필요하다
- D) 어느 쪽이든 동일하다

**Q31.** Agent의 무한 루프를 방지하는 방법으로 적절하지 않은 것은?
- A) max_iterations 설정
- B) 총 토큰 사용량 상한 설정
- C) 시간 제한 (timeout) 설정
- D) temperature를 높인다

**Q32.** MCP 서버를 stdio 방식으로 실행하면 어떤 장점이 있는가?
- A) 처리 속도가 빠르다
- B) 네트워크 없이 로컬에서 동작하므로 폐쇄망에서도 사용 가능
- C) 보안이 강화된다
- D) 여러 클라이언트가 동시 접속 가능하다

**Q33.** 다음 코드에서 문제점은?

```python
while True:
    response = llm.call(messages, tools)
    if response.tool_call:
        result = execute(response.tool_call)
        messages.append(result)
```
- A) messages에 도구 결과를 추가하지 않았다
- B) break 조건이 없어 무한 루프 위험이 있다
- C) temperature가 설정되지 않았다
- D) 도구가 정의되지 않았다

**Q34.** Context Engineering에서 "면책 조항"을 시스템 프롬프트에 포함하는 이유는?
- A) LLM이 더 정확해진다
- B) 금융 컴플라이언스 요구사항으로, Agent 출력에 반드시 포함되어야 하므로
- C) API 비용이 줄어든다
- D) 대화가 더 자연스러워진다

**Q35.** 사내 폐쇄망에서 "사내 DB 조회" 기능을 Agent에 연결할 때, MCP가 Tool보다 나은 이유는?
- A) MCP가 더 빠르다
- B) 한 번 MCP 서버로 만들면 어떤 Agent/모델이든 재사용 가능하고, 모델 교체해도 도구 수정 불필요
- C) MCP가 더 안전하다
- D) Tool은 폐쇄망에서 동작하지 않는다

### 코드 분석 (실무 역량)

**Q36.** 다음 코드의 출력은?

```python
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="2+2는?",
    config=GenerateContentConfig(tools=[calculator_tool], temperature=0),
)
```
- A) "4"라는 텍스트
- B) function_call(calculator, {a:2, b:2, operation:"add"}) 형태의 도구 호출 요청
- C) 오류 발생
- D) 아무것도 반환하지 않는다

**Q37.** Few-shot 예시를 대화 이력에 넣을 때, role은 어떻게 설정하는가?
- A) 예시 질문: role="user", 예시 답변: role="model"
- B) 둘 다 role="system"
- C) 둘 다 role="user"
- D) 예시 질문: role="example", 예시 답변: role="answer"

**Q38.** Agent 루프에서 도구 실행 결과를 LLM에게 돌려줄 때 사용하는 것은?
- A) Part(text=result)
- B) Part(function_response=FunctionResponse(name=..., response=...))
- C) Content(role="tool", parts=[result])
- D) messages.append(result)

**Q39.** 다음 시스템 프롬프트의 문제점은?
```
"당신은 도우미입니다. 잘 답변하세요."
```
- A) 너무 길다
- B) 역할이 모호하고, 행동 규칙/출력 형식/제약조건이 없다
- C) 영어로 쓰지 않았다
- D) 문제없다

**Q40.** MCP 서버의 `@mcp.tool()` 데코레이터가 하는 일은?
- A) 함수를 직접 실행한다
- B) Python 함수를 MCP 프로토콜의 도구로 등록하여 외부에서 호출 가능하게 한다
- C) 함수의 성능을 최적화한다
- D) 함수에 인증을 추가한다

### 종합 설계 (아키텍처 판단)

**Q41.** 금융권에서 "이상 거래 탐지 시스템"을 만든다면, 어떤 구조가 적합한가?
- A) 순수 Agent (LLM이 모든 판단)
- B) 순수 Workflow (규칙 기반만)
- C) 하이브리드: 규칙 기반 탐지(Workflow) + 의심 건에 대한 LLM 분석(Agent)
- D) MCP 서버만으로 충분

**Q42.** Agent 루프에서 토큰 비용이 기하급수적으로 증가하는 이유는?
- A) 모델이 비효율적이어서
- B) 매 루프마다 전체 대화 이력(이전 질문+답변+도구결과)을 다시 입력으로 보내므로
- C) 도구 실행이 비싸서
- D) temperature가 높아서

**Q43.** 다음 중 "Context Engineering의 7가지 구성 요소"에 해당하지 않는 것은?
- A) 시스템 프롬프트
- B) 도구 설명서
- C) LLM의 모델 가중치
- D) Few-shot 예시

**Q44.** 오픈소스 모델(GLM-4.7)이 Tool Calling을 지원하지 않을 때의 대안은?
- A) 사용을 포기한다
- B) 프롬프트로 "JSON 형태로 도구 호출을 출력해"라고 지시하여 시뮬레이션한다
- C) Tool Calling이 되는 모델로 교체한다
- D) MCP를 사용한다

**Q45.** Claude Code CLI가 Agent인 이유는?
- A) Claude라는 이름이 붙어서
- B) LLM(Claude) + 도구(Read/Write/Bash 등) + while 루프 구조이므로
- C) Anthropic이 만들어서
- D) CLI이므로

**Q46.** 사내 폐쇄망에서 Agent를 구축할 때, 다음 중 불가능한 것은?
- A) GLM-4.7로 Agent 루프 구현
- B) MCP 서버로 사내 DB 연결 (stdio)
- C) Tavily API로 웹 검색 (인터넷 필요)
- D) Few-shot 예시 활용

**Q47.** "동일한 질문에 항상 같은 형식의 JSON 응답"을 얻고 싶을 때 가장 효과적인 방법은?
- A) temperature=0만 설정
- B) temperature=0 + Few-shot 예시 (원하는 JSON 형태를 보여줌)
- C) system prompt에 "JSON으로 답해"라고만 쓴다
- D) 여러 번 호출하여 가장 좋은 것을 선택

**Q48.** Anthropic이 말하는 "가능한 가장 단순한 솔루션부터 시작하라"의 실제 의미는?
- A) 코드를 최소화하라
- B) 단일 LLM 호출로 충분한지 먼저 확인하고, 안 되면 Workflow, 그래도 안 되면 Agent
- C) 프레임워크를 쓰지 마라
- D) 비용을 최소화하라

**Q49.** MCP의 3가지 기능은?
- A) Tools, Resources, Prompts
- B) Read, Write, Execute
- C) Input, Process, Output
- D) Client, Server, Protocol

**Q50.** Day 1에서 LangChain/LangGraph를 사용하지 않은 이유는?
- A) 설치가 어려워서
- B) Agent의 본질(while 루프 + LLM + Tool)을 프레임워크 없이 이해해야 프레임워크에 종속되지 않으므로
- C) LangChain이 나쁜 도구여서
- D) Gemini와 호환되지 않아서
