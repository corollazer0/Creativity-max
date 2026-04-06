"""
Step 1-1 Phase 3: 온도(Temperature) 실험
목표: 온도가 LLM 응답에 어떤 영향을 미치는지 직접 확인한다.

온도 = 0: 항상 같은 답 (확정적)
온도 = 2: 매우 창의적/랜덤 (가끔 엉뚱)
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig

question = "사과를 한 단어로 표현하면?"

# === 실험 1: 온도 0 — 같은 질문을 3번 하면? ===
print("=" * 50)
print("[실험 1] 온도 = 0 (확정적)")
print("=" * 50)
for i in range(3):
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=question,
        config=GenerateContentConfig(temperature=0),
    )
    print(f"  {i+1}번째: {response.text.strip()}")

# === 실험 2: 온도 1.5 — 같은 질문을 3번 하면? ===
print()
print("=" * 50)
print("[실험 2] 온도 = 1.5 (창의적)")
print("=" * 50)
for i in range(3):
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=question,
        config=GenerateContentConfig(temperature=1.5),
    )
    # 온도가 높으면 응답이 None일 수 있음 → 안전하게 처리
    text = response.text.strip() if response.text else "(응답 없음 — 온도가 너무 높아 생성 실패!)"
    print(f"  {i+1}번째: {text}")

# 여기서 확인할 것:
# - 온도 0: 3번 다 같은(또는 비슷한) 답이 나오는가?
# - 온도 1.5: 3번 다 다른 답이 나오는가?
# - 온도가 너무 높으면 응답 자체가 실패할 수 있다! (None 반환)
# - Agent 개발에서는 보통 온도 0을 씀 (예측 가능한 행동이 중요하니까)
