"""
Step 1-6 Phase 2: MCP 클라이언트 — MCP 서버에 연결하여 도구 호출
목표: MCP 서버가 제공하는 도구 목록을 조회하고, 도구를 호출해본다.

이 파일 하나로 서버 시작 + 연결 + 도구 호출을 모두 수행.
(01_mcp_server.py를 별도로 실행할 필요 없음)
"""
import sys, os, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../.."))

# Windows 한글 인코딩
import io
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    # === MCP 서버에 연결 (stdio 방식) ===
    server_params = StdioServerParameters(
        command=sys.executable,  # 현재 Python 인터프리터
        args=[os.path.join(os.path.dirname(__file__), "01_mcp_server.py")],
    )

    async with stdio_client(server_params) as (read, write):
        async with ClientSession(read, write) as session:
            # 서버 초기화
            await session.initialize()

            # === 1. 도구 목록 조회 ===
            print("=" * 50)
            print("[1] MCP 서버가 제공하는 도구 목록")
            print("=" * 50)

            tools = await session.list_tools()
            for tool in tools.tools:
                print(f"  - {tool.name}: {tool.description}")
            print()

            # === 2. 도구 호출: calculator ===
            print("=" * 50)
            print("[2] calculator 도구 호출")
            print("=" * 50)

            result = await session.call_tool(
                "calculator",
                arguments={"a": 2847, "b": 391, "operation": "multiply"}
            )
            print(f"  요청: calculator(2847, 391, multiply)")
            print(f"  결과: {result.content[0].text}")
            print()

            # === 3. 도구 호출: greeting ===
            print("=" * 50)
            print("[3] greeting 도구 호출")
            print("=" * 50)

            result = await session.call_tool(
                "greeting",
                arguments={"name": "홍길동", "language": "korean"}
            )
            print(f"  요청: greeting(홍길동, korean)")
            print(f"  결과: {result.content[0].text}")
            print()

            # === 4. 도구 호출: finance_glossary ===
            print("=" * 50)
            print("[4] finance_glossary 도구 호출")
            print("=" * 50)

            for term in ["금리", "PER", "블록체인"]:
                result = await session.call_tool(
                    "finance_glossary",
                    arguments={"term": term}
                )
                print(f"  '{term}' → {result.content[0].text}")

            print()
            print("=" * 50)
            print("[핵심 포인트]")
            print("=" * 50)
            print("1. MCP 서버는 도구를 '제공'만 함 (01_mcp_server.py)")
            print("2. MCP 클라이언트가 도구를 '호출'함 (이 파일)")
            print("3. 서버를 한 번 만들면 어떤 클라이언트(Agent)든 연결 가능")
            print("4. stdio 방식 → 네트워크 불필요 → 폐쇄망에서도 동작!")

if __name__ == "__main__":
    asyncio.run(main())
