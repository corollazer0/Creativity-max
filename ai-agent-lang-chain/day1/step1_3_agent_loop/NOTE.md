# Step 1-3. Agent Loop — 최초의 Agent 직접 구현

## Phase 1: 원리 이해

### Agent의 본질

Step 1-1 (LLM은 텍스트 생성) + Step 1-2 (LLM은 도구 호출 요청) 을 합치면:

```
Agent = while 루프 + LLM 판단 + Tool 실행
```

이것이 전부. 모든 Agent 프레임워크(LangChain, LangGraph 등)는 이 루프를 예쁘게 포장한 것.

### Agent 루프 구조

```python
while True:
    response = LLM에게_질문(메시지들, 도구들)

    if 도구_호출_요청:
        result = 도구_실행(요청)
        메시지들에_결과_추가(result)
        continue  # 다시 LLM에게

    else:  # 텍스트 응답 = 작업 완료
        print(response.text)
        break
```

### 비유

```
상사(사용자):  "내일 서울 날씨 확인하고, 비 오면 우산 주문해줘"

비서(Agent):
  1회차: LLM → "날씨 확인" → get_weather("서울") → "비 예보"
  2회차: LLM → "우산 주문" → order_item("우산") → "주문 완료"
  3회차: LLM → "다 했다" → 최종 답변 텍스트 출력 → 루프 종료
```

### 무한 루프 위험

break 조건이 없으면 Agent가 영원히 도구를 호출 → 비용 폭발.
→ max_iterations로 안전장치 필수.

### 폐쇄망 관점

이 while 루프는 어떤 모델, 어떤 환경에서든 동일하게 적용됨.
GLM-4.7이든 Llama든 Agent의 본질은 같다.

---

## Phase 2: 최소 실험

→ `01_simple_agent.py` 참조

## Phase 3: 구현 + 의도적 실패

→ `02_multi_step_agent.py` 참조
→ `03_infinite_loop.py` 참조
