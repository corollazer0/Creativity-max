"""
Step 1-1 Phase 2: 첫 번째 LLM API 호출
목표: LLM API를 호출하고, 응답 구조를 눈으로 확인한다.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client

# === LLM에게 질문하기 ===
response = client.models.generate_content(
    model="gemini-2.5-flash",       # 사용할 모델
    contents="안녕! 너는 누구야?",    # 사용자의 질문
)

# === 응답 확인 ===
print("=" * 50)
print("[LLM의 응답]")
print(response.text)
print("=" * 50)
print(f"입력 토큰 수: {response.usage_metadata.prompt_token_count}")
print(f"출력 토큰 수: {response.usage_metadata.candidates_token_count}")
print(f"총 토큰 수:   {response.usage_metadata.total_token_count}")
print("=" * 50)

# 여기서 확인할 것:
# 1. LLM이 자연스러운 한국어로 답변하는가?
# 2. 토큰 수가 얼마나 되는가?
# 3. 같은 코드를 여러 번 실행하면 답변이 달라지는가? (온도 기본값 때문)
