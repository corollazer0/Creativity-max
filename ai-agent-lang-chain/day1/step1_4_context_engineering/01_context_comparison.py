"""
Step 1-4 Phase 2: 컨텍스트 품질에 따른 Agent 성능 차이
목표: 같은 Agent인데 컨텍스트 설계만 다르면 결과가 완전히 달라지는 것을 확인한다.

시나리오: "금융 리스크 분석 Agent"
- 나쁜 컨텍스트 vs 좋은 컨텍스트로 같은 질문에 답하게 한다
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig

question = "테슬라 주식을 지금 사야 할까요?"

# === 실험 1: 나쁜 컨텍스트 — 역할도 없고, 제약도 없음 ===
print("=" * 50)
print("[실험 1] 나쁜 컨텍스트 — 아무 지시 없이 질문")
print("=" * 50)

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=question,
    config=GenerateContentConfig(temperature=0, max_output_tokens=500),
)
print(response.text.strip()[:300])
print("...")
print()

# === 실험 2: 좋은 컨텍스트 — 역할 + 제약조건 + 출력 형식 ===
print("=" * 50)
print("[실험 2] 좋은 컨텍스트 — 역할 + 제약 + 출력 형식")
print("=" * 50)

good_system_prompt = """당신은 금융권 10년차 리스크 분석가입니다.

## 행동 규칙
- 투자 추천은 절대 하지 마세요 ("사세요/파세요" 금지)
- 리스크 요인만 객관적으로 분석하세요
- 반드시 아래 형식으로 답변하세요

## 출력 형식
[리스크 요인]
1. (요인 1)
2. (요인 2)
3. (요인 3)

[분석 요약]
(2-3문장으로 요약)

[면책 조항]
"본 분석은 투자 조언이 아닙니다."
"""

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=question,
    config=GenerateContentConfig(
        system_instruction=good_system_prompt,
        temperature=0,
        max_output_tokens=500,
    ),
)
print(response.text.strip()[:500])
print()

# === 비교 ===
print("=" * 50)
print("[비교 결론]")
print("=" * 50)
print("나쁜 컨텍스트: 장황하고, 투자 추천을 할 수도 있고, 형식이 제멋대로")
print("좋은 컨텍스트: 구조화된 분석, 투자 추천 금지, 일관된 출력 형식")
print()
print("→ 같은 LLM인데 컨텍스트만 바꿨을 뿐!")
print("→ Agent 성능 = LLM 성능 × 컨텍스트 품질")
print("→ 금융권에서는 면책 조항, 출력 형식 등이 컴플라이언스 필수 요소")
