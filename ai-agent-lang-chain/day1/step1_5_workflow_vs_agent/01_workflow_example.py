"""
Step 1-5 Phase 2: Workflow 방식 — 코드가 흐름을 결정
목표: "고객 문의 분류 → 답변 생성"을 Workflow(고정 파이프라인)로 구현한다.

Workflow = 코드가 흐름을 결정. LLM은 각 단계에서 텍스트 생성만.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig

def llm_call(prompt, system="", max_tokens=300):
    """단순 LLM 호출 헬퍼"""
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=GenerateContentConfig(
            system_instruction=system or None,
            temperature=0,
            max_output_tokens=max_tokens,
        ),
    )
    return response.text.strip() if response.text else ""

# === Workflow: 고정된 3단계 파이프라인 ===
# 코드가 순서를 결정한다. LLM은 판단하지 않는다.

customer_messages = [
    "카드 결제가 안 돼요",
    "적금 금리가 어떻게 되나요?",
    "앱이 자꾸 튕겨요",
]

print("=" * 60)
print("[Workflow 방식] 고객 문의 처리 파이프라인")
print("코드가 흐름을 결정: 분류 → 답변 → 포맷팅 (순서 고정)")
print("=" * 60)

for msg in customer_messages:
    print(f"\n고객: \"{msg}\"")

    # Step 1: 분류 (LLM은 분류만)
    category = llm_call(
        f"다음 고객 문의를 한 단어로 분류하세요: 카드, 예금, 기술지원 중 하나.\n문의: {msg}",
        max_tokens=50,
    )
    print(f"  [Step 1 분류] → {category}")

    # Step 2: 카테고리별 답변 생성 (LLM은 답변 생성만)
    # 여기서 if/else는 코드가 결정! LLM이 아님!
    if "카드" in category:
        template = "카드 결제 관련 문의입니다. 카드사 고객센터 연결을 안내하세요."
    elif "예금" in category or "적금" in category:
        template = "예금/적금 상품 문의입니다. 현재 금리 정보를 안내하세요."
    else:
        template = "기술 지원 문의입니다. 앱 재설치를 먼저 안내하세요."

    answer = llm_call(
        f"다음 지침에 따라 고객에게 친절하게 답변하세요.\n지침: {template}\n고객 문의: {msg}",
        system="당신은 은행 고객센터 상담원입니다. 존댓말을 사용하세요.",
        max_tokens=200,
    )
    print(f"  [Step 2 답변] → {answer[:100]}...")

    # Step 3: 포맷팅 (코드가 결정)
    print(f"  [Step 3 포맷] → 카테고리: {category} | 자동 로그 기록 완료")

print()
print("=" * 60)
print("[Workflow 특징]")
print("  - 코드가 흐름 결정: 분류 → 답변 → 포맷 (항상 이 순서)")
print("  - LLM은 각 단계에서 텍스트 생성만")
print("  - 예측 가능하고 일관적")
print("  - LLM 호출 횟수: 항상 2회 (분류 1회 + 답변 1회)")
print("  - 비용: 예측 가능")
print("=" * 60)
