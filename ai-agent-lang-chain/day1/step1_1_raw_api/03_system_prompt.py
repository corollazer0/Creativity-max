"""
Step 1-1 Phase 3: 시스템 프롬프트 실험
목표: 같은 질문이라도 시스템 프롬프트에 따라 답변이 완전히 달라지는 것을 확인한다.

시스템 프롬프트 = LLM에게 "너는 이런 역할이야"라고 미리 알려주는 지시문
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig

question = "금리가 오르면 어떻게 되나요?"

# === 역할별 시스템 프롬프트 ===
roles = {
    "금융 전문가": "당신은 20년 경력의 금융 애널리스트입니다. 전문 용어를 사용하여 답변하세요.",
    "초등학생 선생님": "당신은 초등학교 3학년 선생님입니다. 아이들이 이해할 수 있게 아주 쉽게 설명하세요.",
    "시인": "당신은 감성적인 시인입니다. 모든 답변을 시(詩) 형태로 작성하세요.",
}

for role_name, system_prompt in roles.items():
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=question,
        config=GenerateContentConfig(
            system_instruction=system_prompt,
            temperature=0,       # 역할 효과만 보기 위해 온도 고정
            max_output_tokens=1000,  # 답변 길이 제한 (thinking 토큰도 포함되므로 넉넉하게)
        ),
    )
    print("=" * 50)
    print(f"[역할: {role_name}]")
    print(f"시스템 프롬프트: {system_prompt}")
    print("-" * 50)
    print(response.text.strip())
    print(f"(토큰: 입력 {response.usage_metadata.prompt_token_count} / 출력 {response.usage_metadata.candidates_token_count})")
    print()

# 여기서 확인할 것:
# - 같은 질문인데 답변 스타일이 완전히 다른가?
# - 시스템 프롬프트가 LLM의 "성격"을 결정한다
# - Agent 개발에서 시스템 프롬프트 = Agent의 행동 규칙을 정의하는 핵심 도구
# - 폐쇄망 관점: GLM-4.7도 system_instruction을 동일하게 지원함
