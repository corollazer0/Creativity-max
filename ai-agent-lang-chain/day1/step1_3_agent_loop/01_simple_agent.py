"""
Step 1-3 Phase 2: 첫 번째 Agent — while 루프 하나로 완성
목표: Agent의 본질(while 루프 + LLM 판단 + Tool 실행)을 30줄 이내로 구현한다.

이것이 모든 Agent 프레임워크의 핵심 구조.
LangChain의 agent.invoke()도 내부는 이 루프다.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import (
    GenerateContentConfig, Tool, FunctionDeclaration,
    Content, Part, FunctionResponse,
)

# === 도구 정의 (설명서) ===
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

# === 도구 실행 함수 (실제 동작) ===
def execute_tool(name, args):
    """LLM이 요청한 도구를 실제로 실행하는 함수"""
    if name == "calculator":
        a, b, op = args["a"], args["b"], args["operation"]
        if op == "add":      return a + b
        if op == "subtract": return a - b
        if op == "multiply": return a * b
        if op == "divide":   return a / b
    return "알 수 없는 도구"

# === Agent 루프 ===
question = "15 곱하기 7은 뭐야?"
print(f"[사용자] {question}")
print()

# 대화 이력 (LLM에게 보낼 메시지들)
messages = [Content(role="user", parts=[Part(text=question)])]

config = GenerateContentConfig(tools=[tools], temperature=0)
iteration = 0

while True:
    iteration += 1
    print(f"--- Agent 루프 {iteration}회차 ---")

    # 1. LLM에게 질문
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=messages,
        config=config,
    )

    # 2. 응답 분석
    part = response.candidates[0].content.parts[0]

    if part.function_call:
        # LLM이 도구 호출을 요청함
        fc = part.function_call
        args = dict(fc.args)
        print(f"  LLM 판단: '{fc.name}' 도구를 써야겠다")
        print(f"  요청 인자: {args}")

        # 3. 우리 코드가 도구 실행
        result = execute_tool(fc.name, args)
        print(f"  실행 결과: {result}")

        # 4. 결과를 대화 이력에 추가 → 다시 LLM에게
        messages.append(response.candidates[0].content)
        messages.append(Content(
            role="user",
            parts=[Part(function_response=FunctionResponse(
                name=fc.name,
                response={"result": result}
            ))]
        ))
        # continue → 루프 처음으로 돌아가 LLM에게 다시 질문

    else:
        # LLM이 텍스트로 답변 = 작업 완료
        print(f"  LLM 최종 답변: {part.text}")
        print()
        print(f"=== Agent 완료 (총 {iteration}회 루프) ===")
        break  # 루프 종료!

# 여기서 확인할 것:
# - 1회차: LLM이 calculator 도구 호출 요청
# - 2회차: 결과를 받은 LLM이 최종 텍스트 답변
# - 이 while 루프가 Agent의 전부!
