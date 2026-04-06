"""
Step 1-6 Phase 3: Tool 방식 vs MCP 방식 비교
목표: 같은 기능(계산기)을 Tool과 MCP 두 방식으로 구현하여 차이를 직접 체감한다.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))

import io
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")

print("=" * 60)
print("Tool 방식 vs MCP 방식 비교")
print("=" * 60)
print()

# === Tool 방식 (Step 1-2에서 배운 것) ===
print("[Tool 방식] — 코드 안에 직접 정의")
print("-" * 60)
print("""
# Agent A (Python 파일)
def calculator(a, b, op):        # ← 이 함수는 여기에만 존재
    if op == "add": return a + b
    ...

# Agent B (다른 Python 파일)
def calculator(a, b, op):        # ← 같은 코드를 또 만들어야 함!
    if op == "add": return a + b
    ...

특징:
  ✅ 간단함 — 한 파일에 다 있어서 이해하기 쉬움
  ❌ 재사용 불가 — Agent마다 도구를 다시 정의해야 함
  ❌ 일관성 위험 — Agent A와 B의 calculator가 다르게 동작할 수 있음
""")

# === MCP 방식 ===
print("[MCP 방식] — 별도 서버로 분리")
print("-" * 60)
print("""
# MCP 서버 (01_mcp_server.py) — 한 번만 만듦
@mcp.tool()
def calculator(a, b, operation):
    ...

# Agent A → MCP 서버에 연결 → calculator 호출
# Agent B → 같은 MCP 서버에 연결 → 같은 calculator 호출
# Agent C (다른 언어, 다른 팀) → 같은 MCP 서버에 연결 가능!

특징:
  ✅ 재사용 — 한 번 만들면 어떤 Agent든 연결
  ✅ 일관성 — 모든 Agent가 동일한 도구를 사용
  ✅ 독립 배포 — 도구를 업데이트해도 Agent 코드 수정 불필요
  ❌ 복잡함 — 서버/클라이언트 구조, 비동기 코드 필요
""")

# === 언제 뭘 쓸까? ===
print("=" * 60)
print("[판단 기준] 언제 Tool, 언제 MCP?")
print("=" * 60)
print("""
┌─────────────────────────────────────────────────┐
│ Tool 직접 정의가 적합한 경우                       │
│   - 프로토타입 / 학습 / 실험                      │
│   - Agent 하나에서만 쓰는 도구                     │
│   - 빠르게 만들고 버릴 코드                        │
├─────────────────────────────────────────────────┤
│ MCP 서버가 적합한 경우                             │
│   - 여러 Agent가 공유하는 도구                     │
│   - 사내 시스템(DB, API) 연결                     │
│   - 팀 간 도구 공유                               │
│   - 도구와 Agent를 독립적으로 업데이트하고 싶을 때   │
└─────────────────────────────────────────────────┘
""")

print("=" * 60)
print("[폐쇄망 적용 시나리오]")
print("=" * 60)
print("""
사내 폐쇄망에서:
  1. "사내 DB 조회" MCP 서버 구축 (Python, stdio 방식)
  2. "사내 문서 검색" MCP 서버 구축
  3. "컴플라이언스 검증" MCP 서버 구축

  → GLM-4.7 Agent가 이 3개 MCP 서버에 연결
  → 나중에 모델을 바꿔도 MCP 서버는 그대로 재사용
  → 도구 업데이트해도 Agent 코드 수정 불필요
  → 이것이 MCP의 진짜 가치: 도구와 모델의 분리
""")
