"""
Step 1-2 Phase 2: Tool Calling 기초
목표: LLM이 도구를 "요청"하고, 우리 코드가 "실행"하는 과정을 눈으로 확인한다.

핵심: LLM은 실행하지 않는다. JSON으로 "이 도구 써달라"고 요청할 뿐이다.
"""
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig, Tool, FunctionDeclaration

# === 1단계: 도구 정의 ===
# LLM에게 "너는 이런 도구를 쓸 수 있어"라고 알려주는 것
# 실제 함수가 아니라 "설명서(스키마)"를 주는 것!

calculator_tool = Tool(
    function_declarations=[
        FunctionDeclaration(
            name="calculator",
            description="두 숫자의 사칙연산을 수행합니다. 덧셈, 뺄셈, 곱셈, 나눗셈을 할 수 있습니다.",
            parameters={
                "type": "object",
                "properties": {
                    "a": {"type": "number", "description": "첫 번째 숫자"},
                    "b": {"type": "number", "description": "두 번째 숫자"},
                    "operation": {
                        "type": "string",
                        "description": "연산 종류: add, subtract, multiply, divide",
                        "enum": ["add", "subtract", "multiply", "divide"]
                    }
                },
                "required": ["a", "b", "operation"]
            }
        )
    ]
)

# === 2단계: LLM에게 질문 (도구 포함) ===
print("=" * 50)
print("[2단계] LLM에게 질문 + 도구 제공")
print("=" * 50)

question = "2847 곱하기 391은 얼마야?"
print(f"질문: {question}")
print()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=question,
    config=GenerateContentConfig(
        tools=[calculator_tool],
        temperature=0,
    ),
)

# === 3단계: LLM의 응답 확인 — 도구 호출 요청이 있는지 ===
print("=" * 50)
print("[3단계] LLM의 응답 분석")
print("=" * 50)

# 응답의 각 파트를 확인
for part in response.candidates[0].content.parts:
    if part.function_call:
        fc = part.function_call
        print(f"  LLM이 요청한 도구: {fc.name}")
        print(f"  전달한 인자: {dict(fc.args)}")
        print()
        print("  → LLM은 '계산해줘'라고 요청만 했을 뿐, 직접 계산하지 않았다!")
        print()

        # === 4단계: 우리 코드가 직접 실행 ===
        print("=" * 50)
        print("[4단계] 우리 코드가 도구를 실행")
        print("=" * 50)

        args = dict(fc.args)
        a, b, op = args["a"], args["b"], args["operation"]

        # 이 부분이 "우리가 만든 코드"가 실행하는 것
        if op == "add":
            result = a + b
        elif op == "subtract":
            result = a - b
        elif op == "multiply":
            result = a * b
        elif op == "divide":
            result = a / b

        print(f"  실행: {a} {op} {b} = {result}")
        print(f"  → 이 계산은 LLM이 아니라 Python이 수행했다!")

    elif part.text:
        print(f"  LLM이 텍스트로 답변: {part.text}")

# 여기서 확인할 것:
# 1. LLM은 {"name": "calculator", "args": {...}} 형태의 JSON을 응답에 포함
# 2. 실제 계산은 우리 Python 코드의 if/elif 블록이 수행
# 3. LLM은 "어떤 도구를, 어떤 인자로 호출할지" 판단만 함
