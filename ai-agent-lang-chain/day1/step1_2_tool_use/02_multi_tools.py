"""
Step 1-2 Phase 3: 여러 도구 중 LLM이 알아서 고르는 것을 확인
목표: 도구가 여러 개일 때, LLM이 질문에 맞는 도구를 스스로 선택하는 과정을 관찰한다.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig, Tool, FunctionDeclaration

# === 도구 3개 정의 ===

tools = Tool(
    function_declarations=[
        FunctionDeclaration(
            name="calculator",
            description="두 숫자의 사칙연산(덧셈, 뺄셈, 곱셈, 나눗셈)을 수행합니다.",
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
        FunctionDeclaration(
            name="get_weather",
            description="특정 도시의 현재 날씨를 조회합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "city": {"type": "string", "description": "날씨를 조회할 도시 이름"}
                },
                "required": ["city"]
            }
        ),
        FunctionDeclaration(
            name="translate",
            description="텍스트를 지정된 언어로 번역합니다.",
            parameters={
                "type": "object",
                "properties": {
                    "text": {"type": "string", "description": "번역할 텍스트"},
                    "target_language": {"type": "string", "description": "번역 대상 언어 (예: English, Japanese, Korean)"}
                },
                "required": ["text", "target_language"]
            }
        ),
    ]
)

# === 3가지 다른 질문 → LLM이 어떤 도구를 고르는지 관찰 ===

questions = [
    "123 더하기 456은?",
    "도쿄 날씨 어때?",
    "'좋은 아침입니다'를 영어로 번역해줘",
]

config = GenerateContentConfig(tools=[tools], temperature=0)

for q in questions:
    print("=" * 50)
    print(f"질문: {q}")

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=q,
        config=config,
    )

    for part in response.candidates[0].content.parts:
        if part.function_call:
            fc = part.function_call
            print(f"  → 선택한 도구: {fc.name}")
            print(f"     인자: {dict(fc.args)}")
        elif part.text:
            print(f"  → 텍스트 응답: {part.text.strip()}")
    print()

# 여기서 확인할 것:
# - "123 더하기 456" → calculator 선택
# - "도쿄 날씨" → get_weather 선택
# - "번역해줘" → translate 선택
# - LLM이 질문 내용을 분석하여 적합한 도구를 스스로 선택한다!
# - 도구의 description이 이 선택의 핵심 근거가 된다
