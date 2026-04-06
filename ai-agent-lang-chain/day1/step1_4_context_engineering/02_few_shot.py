"""
Step 1-4 Phase 3: Few-Shot 예시로 Agent 행동 패턴 제어
목표: 예시(Few-shot)를 컨텍스트에 넣으면 LLM이 그 패턴을 따르는 것을 확인한다.

Few-shot = "이런 식으로 해줘"라고 예시를 보여주는 것
Zero-shot = 예시 없이 지시만 주는 것
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig, Content, Part

question = "삼성전자에 대해 분석해줘"

# === 실험 1: Zero-shot — 예시 없이 지시만 ===
print("=" * 50)
print("[실험 1] Zero-shot — 예시 없이 지시만")
print("=" * 50)

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=question,
    config=GenerateContentConfig(
        system_instruction="기업 분석을 JSON 형태로 출력하세요.",
        temperature=0,
        max_output_tokens=500,
    ),
)
print(response.text.strip()[:400])
print()

# === 실험 2: Few-shot — 예시를 보여줌 ===
print("=" * 50)
print("[실험 2] Few-shot — 예시를 대화 이력에 포함")
print("=" * 50)

# 예시를 대화 이력으로 제공
messages = [
    # 예시 1: 사용자 질문
    Content(role="user", parts=[Part(text="애플에 대해 분석해줘")]),
    # 예시 1: 원하는 답변 형태
    Content(role="model", parts=[Part(text="""{
  "company": "Apple Inc.",
  "ticker": "AAPL",
  "sector": "Technology",
  "strengths": ["강력한 브랜드", "서비스 매출 성장", "생태계 락인"],
  "risks": ["중국 의존도", "혁신 둔화 우려", "규제 리스크"],
  "verdict": "안정적 성장주, 밸류에이션 부담"
}""")]),
    # 실제 질문
    Content(role="user", parts=[Part(text=question)]),
]

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=messages,
    config=GenerateContentConfig(
        system_instruction="기업 분석을 JSON 형태로 출력하세요.",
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
print("Zero-shot: JSON이라고 했지만 형태가 불확실할 수 있음")
print("Few-shot:  예시와 동일한 구조의 JSON을 일관되게 출력")
print()
print("→ Few-shot 예시 = Agent의 출력 형식을 강제하는 가장 확실한 방법")
print("→ 폐쇄망 약한 모델에서 특히 효과적 (지시보다 예시가 더 잘 통함)")
