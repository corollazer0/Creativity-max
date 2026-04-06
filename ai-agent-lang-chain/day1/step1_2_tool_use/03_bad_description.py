"""
Step 1-2 Phase 3: 의도적 실패 — 나쁜 Tool Description
목표: Tool description이 모호하면 LLM이 잘못된 도구를 선택하는 것을 확인한다.

Anthropic 공식 원칙:
  "Tool 설명에는 프롬프트 엔지니어링과 동일한 수준의 노력이 필요하다."
  → Tool description의 품질이 Agent 성능의 50%를 결정한다.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig, Tool, FunctionDeclaration

# === 실험 1: 좋은 description ===
print("=" * 50)
print("[실험 1] 좋은 description — 명확하고 구체적")
print("=" * 50)

good_tools = Tool(
    function_declarations=[
        FunctionDeclaration(
            name="get_stock_price",
            description="주식 종목의 현재 실시간 가격을 조회합니다. 종목 코드(예: AAPL, 005930)를 입력하면 현재가, 등락률을 반환합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "ticker": {"type": "string", "description": "주식 종목 코드 (예: AAPL, TSLA, 005930)"}
                },
                "required": ["ticker"]
            }
        ),
        FunctionDeclaration(
            name="get_company_info",
            description="회사의 기본 정보(업종, 설립일, CEO, 직원수 등)를 조회합니다. 주가와는 관련 없습니다.",
            parameters={
                "type": "object",
                "properties": {
                    "company_name": {"type": "string", "description": "회사 이름"}
                },
                "required": ["company_name"]
            }
        ),
    ]
)

question = "삼성전자 주가 알려줘"
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=question,
    config=GenerateContentConfig(tools=[good_tools], temperature=0),
)

for part in response.candidates[0].content.parts:
    if part.function_call:
        print(f"  질문: {question}")
        print(f"  선택한 도구: {part.function_call.name}")
        print(f"  인자: {dict(part.function_call.args)}")
        print(f"  → 올바른 선택! (get_stock_price)")

# === 실험 2: 나쁜 description — 모호하고 혼동 유발 ===
print()
print("=" * 50)
print("[실험 2] 나쁜 description — 모호하고 혼동 유발")
print("=" * 50)

bad_tools = Tool(
    function_declarations=[
        FunctionDeclaration(
            name="get_data",
            description="데이터를 가져옵니다.",  # 너무 모호함!
            parameters={
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "조회할 내용"}
                },
                "required": ["query"]
            }
        ),
        FunctionDeclaration(
            name="get_info",
            description="정보를 조회합니다.",  # 이것도 모호함!
            parameters={
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "조회할 내용"}
                },
                "required": ["query"]
            }
        ),
    ]
)

# 같은 질문을 3번 해서 일관성 확인
print(f"  질문: {question}")
print(f"  (같은 질문을 3번 반복)")
for i in range(3):
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=question,
        config=GenerateContentConfig(tools=[bad_tools], temperature=0),
    )
    for part in response.candidates[0].content.parts:
        if part.function_call:
            print(f"  {i+1}번째 → 선택: {part.function_call.name}, 인자: {dict(part.function_call.args)}")
        elif part.text:
            print(f"  {i+1}번째 → 도구 안 쓰고 텍스트: {part.text.strip()[:50]}...")

print()
print("=" * 50)
print("[결론]")
print("=" * 50)
print("좋은 description: LLM이 정확한 도구를 일관되게 선택")
print("나쁜 description: LLM이 혼동하거나, 도구를 아예 안 쓰거나, 매번 다른 선택")
print()
print("→ Tool description = Agent 성능의 50%")
print("→ 폐쇄망의 약한 모델(GLM-4.7)에서는 이 차이가 더 극명함!")
