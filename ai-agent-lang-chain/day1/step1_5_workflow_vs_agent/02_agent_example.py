"""
Step 1-5 Phase 3: Agent 방식 — LLM이 흐름을 결정
목표: 같은 "고객 문의 처리"를 Agent(동적 판단)로 구현하여 Workflow와 비교한다.

Agent = LLM이 흐름을 결정. 어떤 도구를, 어떤 순서로 쓸지 스스로 판단.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import (
    GenerateContentConfig, Tool, FunctionDeclaration,
    Content, Part, FunctionResponse,
)

# === 도구 정의 ===
tools = Tool(
    function_declarations=[
        FunctionDeclaration(
            name="classify_inquiry",
            description="고객 문의를 카테고리(카드/예금/기술지원)로 분류합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "message": {"type": "string", "description": "고객 문의 내용"}
                },
                "required": ["message"]
            }
        ),
        FunctionDeclaration(
            name="get_card_info",
            description="카드 관련 정보(결제 오류, 한도 등)를 조회합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "issue": {"type": "string", "description": "카드 관련 문제"}
                },
                "required": ["issue"]
            }
        ),
        FunctionDeclaration(
            name="get_interest_rate",
            description="예금/적금 금리 정보를 조회합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "product_type": {"type": "string", "description": "상품 유형 (예금/적금)"}
                },
                "required": ["product_type"]
            }
        ),
        FunctionDeclaration(
            name="create_tech_ticket",
            description="기술 지원 티켓을 생성합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "issue": {"type": "string", "description": "기술 문제 설명"}
                },
                "required": ["issue"]
            }
        ),
    ]
)

# === 도구 실행 (가짜 데이터) ===
def execute_tool(name, args):
    if name == "classify_inquiry":
        msg = args["message"]
        if "카드" in msg or "결제" in msg: return {"category": "카드"}
        if "금리" in msg or "적금" in msg or "예금" in msg: return {"category": "예금"}
        return {"category": "기술지원"}
    if name == "get_card_info":
        return {"status": "결제 시스템 정상", "suggestion": "카드사 1588-0000 문의"}
    if name == "get_interest_rate":
        return {"savings_rate": "3.5%", "deposit_rate": "3.2%"}
    if name == "create_tech_ticket":
        return {"ticket_id": "TECH-2026-0042", "status": "접수 완료"}
    return {"error": "알 수 없는 도구"}

# === Agent 루프 ===
system_prompt = """당신은 은행 고객센터 AI 상담원입니다.
고객 문의를 받으면 적절한 도구를 사용하여 해결하세요.
존댓말을 사용하세요."""

customer_messages = [
    "카드 결제가 안 돼요",
    "적금 금리가 어떻게 되나요?",
    "앱이 자꾸 튕겨요",
]

config = GenerateContentConfig(
    tools=[tools],
    temperature=0,
    system_instruction=system_prompt,
    max_output_tokens=1000,
)

print("=" * 60)
print("[Agent 방식] 고객 문의 처리")
print("LLM이 흐름을 결정: 어떤 도구를, 어떤 순서로 쓸지 스스로 판단")
print("=" * 60)

for msg in customer_messages:
    print(f"\n고객: \"{msg}\"")

    messages = [Content(role="user", parts=[Part(text=msg)])]
    iteration = 0
    total_tool_calls = 0

    while iteration < 5:
        iteration += 1

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=messages,
            config=config,
        )

        part = response.candidates[0].content.parts[0]

        if part.function_call:
            fc = part.function_call
            args = dict(fc.args)
            result = execute_tool(fc.name, args)
            total_tool_calls += 1
            print(f"  [루프 {iteration}] 도구: {fc.name}({args}) → {result}")

            messages.append(response.candidates[0].content)
            messages.append(Content(
                role="user",
                parts=[Part(function_response=FunctionResponse(
                    name=fc.name, response=result
                ))]
            ))
        else:
            print(f"  [답변] {part.text[:100]}...")
            print(f"  (루프 {iteration}회, 도구 호출 {total_tool_calls}회)")
            break

print()
print("=" * 60)
print("[Agent 특징]")
print("  - LLM이 흐름 결정: 어떤 도구를 쓸지 스스로 판단")
print("  - 도구 호출 횟수: 예측 불가 (1~3회 이상)")
print("  - 유연하지만 비용과 지연시간 예측 어려움")
print("  - 같은 문의에도 다른 경로를 탈 수 있음")
print("=" * 60)
