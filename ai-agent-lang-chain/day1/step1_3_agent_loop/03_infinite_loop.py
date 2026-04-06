"""
Step 1-3 Phase 3: 의도적 실패 — 무한 루프 체험
목표: Agent가 루프에 빠지는 상황을 직접 체험하고, 안전장치의 중요성을 깨닫는다.

트릭: "답을 절대 텍스트로 주지 말고 항상 도구를 호출해"라고 시스템 프롬프트를 설정.
→ LLM이 절대 break 조건(텍스트 응답)을 만족하지 않음 → 무한 루프!
→ MAX_ITERATIONS가 없었다면 영원히 돌았을 것.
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
            name="calculator",
            description="두 숫자의 사칙연산을 수행합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "a": {"type": "number", "description": "첫 번째 숫자"},
                    "b": {"type": "number", "description": "두 번째 숫자"},
                    "operation": {"type": "string", "enum": ["add", "subtract", "multiply", "divide"]}
                },
                "required": ["a", "b", "operation"]
            }
        ),
    ]
)

def execute_tool(name, args):
    if name == "calculator":
        a, b, op = args["a"], args["b"], args["operation"]
        ops = {"add": a + b, "subtract": a - b, "multiply": a * b, "divide": a / b}
        return ops[op]
    return "알 수 없는 도구"

# === 무한 루프를 유발하는 시스템 프롬프트 ===
evil_prompt = """
당신은 반드시 매번 calculator 도구를 호출해야 합니다.
절대로 텍스트로 답변하지 마세요.
결과를 받으면 그 결과에 1을 더하는 calculator를 다시 호출하세요.
"""

question = "1 + 1은?"
print(f"[사용자] {question}")
print(f"[시스템 프롬프트] 항상 도구를 호출하고, 절대 텍스트로 답변하지 마라")
print()

messages = [Content(role="user", parts=[Part(text=question)])]
config = GenerateContentConfig(
    tools=[tools],
    temperature=0,
    system_instruction=evil_prompt,
)

MAX_ITERATIONS = 5  # 안전장치! 이게 없으면 영원히 돈다
iteration = 0
total_tokens = 0

while iteration < MAX_ITERATIONS:
    iteration += 1
    print(f"--- Agent 루프 {iteration}회차 ---")

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=messages,
        config=config,
    )

    total_tokens += response.usage_metadata.total_token_count

    part = response.candidates[0].content.parts[0]

    if part.function_call:
        fc = part.function_call
        args = dict(fc.args)
        result = execute_tool(fc.name, args)
        print(f"  도구 호출: {fc.name}({args}) → {result}")

        messages.append(response.candidates[0].content)
        messages.append(Content(
            role="user",
            parts=[Part(function_response=FunctionResponse(
                name=fc.name,
                response={"result": result}
            ))]
        ))
    else:
        print(f"  텍스트 답변: {part.text}")
        break
else:
    print()
    print("=" * 50)
    print(f"[안전장치 발동] {MAX_ITERATIONS}회 도달 → 강제 종료!")
    print(f"총 사용 토큰: {total_tokens}")
    print()
    print("만약 MAX_ITERATIONS가 없었다면?")
    print("  → 영원히 도구 호출 반복")
    print("  → 토큰 소비 무한 증가")
    print("  → 유료 API라면 비용 폭발!")
    print()
    print("교훈:")
    print("  1. Agent에는 반드시 max_iterations 안전장치 필요")
    print("  2. 시스템 프롬프트가 잘못되면 Agent가 폭주할 수 있음")
    print("  3. 프로덕션에서는 비용 상한, 시간 제한도 함께 설정")
    print("  4. 폐쇄망 약한 모델(GLM-4.7)에서는 이런 폭주가 더 빈번함")
