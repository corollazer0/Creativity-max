"""
Step 1-6 Phase 2: 나만의 MCP 서버 만들기
목표: 도구를 제공하는 MCP 서버를 직접 만든다.

이 파일을 실행하면 MCP 서버가 시작됨.
02_mcp_client.py에서 이 서버에 연결하여 도구를 호출함.

실행 방법: python day1/step1_6_mcp/01_mcp_server.py
(별도 터미널에서 실행 → 서버가 대기 상태로 유지됨)
"""
from mcp.server.fastmcp import FastMCP

# === MCP 서버 생성 ===
mcp = FastMCP("MyFirstMCPServer")

# === 도구 1: 계산기 ===
@mcp.tool()
def calculator(a: float, b: float, operation: str) -> str:
    """두 숫자의 사칙연산을 수행합니다.

    Args:
        a: 첫 번째 숫자
        b: 두 번째 숫자
        operation: 연산 종류 (add, subtract, multiply, divide)
    """
    ops = {
        "add": a + b,
        "subtract": a - b,
        "multiply": a * b,
        "divide": a / b if b != 0 else "0으로 나눌 수 없습니다",
    }
    result = ops.get(operation, "지원하지 않는 연산")
    return f"{a} {operation} {b} = {result}"

# === 도구 2: 인사말 생성 ===
@mcp.tool()
def greeting(name: str, language: str = "korean") -> str:
    """이름을 받아 인사말을 생성합니다.

    Args:
        name: 인사할 대상의 이름
        language: 인사말 언어 (korean, english, japanese)
    """
    greetings = {
        "korean": f"안녕하세요, {name}님! 만나서 반갑습니다.",
        "english": f"Hello, {name}! Nice to meet you.",
        "japanese": f"こんにちは、{name}さん！はじめまして。",
    }
    return greetings.get(language, f"Hi, {name}!")

# === 도구 3: 금융 용어 사전 ===
@mcp.tool()
def finance_glossary(term: str) -> str:
    """금융 용어의 뜻을 조회합니다.

    Args:
        term: 조회할 금융 용어
    """
    glossary = {
        "금리": "돈을 빌려주거나 빌릴 때 적용되는 이자의 비율",
        "PER": "주가수익비율. 주가를 주당순이익으로 나눈 값. 낮을수록 저평가",
        "ROE": "자기자본이익률. 자기자본 대비 순이익의 비율. 높을수록 효율적",
        "ETF": "상장지수펀드. 특정 지수를 추종하는 펀드를 주식처럼 거래",
        "듀레이션": "채권의 가중평균 만기. 금리 변동에 대한 민감도를 나타냄",
    }
    return glossary.get(term, f"'{term}'은(는) 사전에 등록되지 않은 용어입니다.")

if __name__ == "__main__":
    # stdio 방식으로 실행 (로컬, 가장 간단, 폐쇄망 호환)
    print("MCP 서버 시작! (종료: Ctrl+C)")
    print(f"제공하는 도구: calculator, greeting, finance_glossary")
    mcp.run(transport="stdio")
