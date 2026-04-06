"""
Step 1-3 Phase 3: 여러 단계를 거치는 Agent
목표: Agent가 도구를 여러 번 호출하며 복잡한 작업을 수행하는 것을 확인한다.

질문: "123 + 456의 결과에 10을 곱하면?"
→ Agent는 덧셈 먼저, 그 다음 곱셈을 해야 한다 (2단계)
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

# === 도구 실행 ===
def execute_tool(name, args):
    if name == "calculator":
        a, b, op = args["a"], args["b"], args["operation"]
        ops = {"add": a + b, "subtract": a - b, "multiply": a * b, "divide": a / b}
        return ops[op]
    return "알 수 없는 도구"

# === Agent 루프 ===
question = "123 더하기 456의 결과에 10을 곱하면 얼마야?"
print(f"[사용자] {question}")
print()

messages = [Content(role="user", parts=[Part(text=question)])]
config = GenerateContentConfig(tools=[tools], temperature=0)

MAX_ITERATIONS = 5  # 안전장치: 최대 5번까지만 루프
iteration = 0

while iteration < MAX_ITERATIONS:
    iteration += 1
    print(f"--- Agent 루프 {iteration}회차 ---")

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=messages,
        config=config,
    )

    part = response.candidates[0].content.parts[0]

    if part.function_call:
        fc = part.function_call
        args = dict(fc.args)
        print(f"  LLM 판단: '{fc.name}({args})'")

        result = execute_tool(fc.name, args)
        print(f"  실행 결과: {result}")

        messages.append(response.candidates[0].content)
        messages.append(Content(
            role="user",
            parts=[Part(function_response=FunctionResponse(
                name=fc.name,
                response={"result": result}
            ))]
        ))
    else:
        print(f"  LLM 최종 답변: {part.text}")
        print()
        print(f"=== Agent 완료 (총 {iteration}회 루프) ===")
        break
else:
    # MAX_ITERATIONS에 도달하면 여기로
    print()
    print(f"=== 안전장치 발동! {MAX_ITERATIONS}회 초과 → 강제 종료 ===")

# 여기서 확인할 것:
# - 1회차: 123 + 456 = 579 (덧셈 먼저)
# - 2회차: 579 * 10 = 5790 (곱셈)
# - 3회차: "5790입니다" (최종 답변)
# - LLM이 스스로 "어떤 순서로 계산할지" 판단함!
# - MAX_ITERATIONS 안전장치가 무한루프를 방지
