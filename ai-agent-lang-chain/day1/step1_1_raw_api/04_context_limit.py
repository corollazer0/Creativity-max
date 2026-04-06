"""
Step 1-1 Phase 3: 컨텍스트 윈도우 한계 체감 (의도적 실패)
목표: LLM에 너무 많은 텍스트를 넣으면 어떤 일이 생기는지 직접 체험한다.

컨텍스트 윈도우 = LLM이 한 번에 읽을 수 있는 텍스트의 최대 크기
비유: 책상 크기. 책상이 크면 많은 서류를 펼쳐놓을 수 있고, 작으면 못 펼침.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))
from common import client
from google.genai.types import GenerateContentConfig

# === 실험 1: 짧은 텍스트 → 정상 동작 ===
print("=" * 50)
print("[실험 1] 짧은 텍스트 (정상)")
print("=" * 50)

short_text = "오늘 점심 메뉴 추천해줘."
response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=short_text,
    config=GenerateContentConfig(temperature=0),
)
print(f"입력: {short_text}")
print(f"응답: {response.text.strip()}")
print(f"입력 토큰: {response.usage_metadata.prompt_token_count}")

# === 실험 2: 매우 긴 텍스트 → 토큰 수 폭발 확인 ===
print()
print("=" * 50)
print("[실험 2] 긴 텍스트 (토큰 수 확인)")
print("=" * 50)

# "안녕하세요"를 1000번 반복 → 대략 수천 토큰
long_text = "안녕하세요. 오늘 날씨가 좋습니다. " * 1000
long_text += "\n\n위 텍스트를 한 문장으로 요약해주세요."

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=long_text,
    config=GenerateContentConfig(temperature=0),
)
print(f"입력 길이: {len(long_text)}글자")
print(f"입력 토큰: {response.usage_metadata.prompt_token_count}")
print(f"출력 토큰: {response.usage_metadata.candidates_token_count}")
print(f"응답: {response.text.strip()}")

# === 실험 3: 의도적 실패 — max_output_tokens를 극단적으로 제한 ===
print()
print("=" * 50)
print("[실험 3] 출력 토큰 5개로 제한 (의도적 실패)")
print("=" * 50)

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="대한민국의 역사를 자세히 설명해주세요.",
    config=GenerateContentConfig(
        temperature=0,
        max_output_tokens=5,  # 겨우 5토큰만 허용
    ),
)
print(f"응답: {response.text.strip()}")
print(f"출력 토큰: {response.usage_metadata.candidates_token_count}")
print("→ 5토큰으로는 의미있는 답변이 불가능함을 확인!")

# === 비용 관점 요약 ===
print()
print("=" * 50)
print("[비용 관점 정리]")
print("=" * 50)
print("Gemini 2.5 Flash 무료 티어:")
print("  - 과금 없음 (AI Studio 키)")
print("  - 하지만 유료 API라면?")
print("    입력 토큰이 많을수록 → 비용 증가")
print("    출력 토큰이 많을수록 → 비용 증가 (출력이 더 비쌈)")
print("    → Agent가 루프를 돌면 토큰이 기하급수적으로 늘어남!")
print()
print("폐쇄망 관점:")
print("  - GLM-4.7도 동일한 컨텍스트 윈도우 제한 존재")
print("  - 오픈소스 모델은 보통 4K~32K 토큰 (상용 모델보다 작음)")
print("  - 긴 문서를 넣으려면 RAG(검색 증강 생성)가 필요 → Day 2에서 학습")
