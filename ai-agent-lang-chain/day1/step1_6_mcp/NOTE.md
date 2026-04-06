# Step 1-6. MCP — LLM의 USB 포트

## Phase 1: 원리 이해

### MCP란?

Model Context Protocol. Anthropic이 2024년 말 발표한 **LLM ↔ 도구 연결 표준 프로토콜**.

### 왜 필요한가

```
[Tool 방식 — 직접 정의]
  LLM 3개 × 도구 5개 = 15개 연결 (N×M 문제)
  각 LLM마다 도구를 따로 정의해야 함

[MCP 방식 — 표준 프로토콜]
  LLM 3개 + 도구 5개 = 8개 연결 (N+M)
  도구를 한 번만 MCP 서버로 만들면 어떤 LLM이든 연결 가능
```

### 비유

```
Tool = 각 기기 전용 충전기 (아이폰 전용, 삼성 전용, ...)
MCP  = USB-C (어떤 기기든 하나의 포트로 연결)
```

### Tool vs MCP 핵심 차이

```
Tool  = 내 코드 안에 직접 정의 → 이 프로그램에서만 사용 가능
MCP   = 별도 서버로 분리       → 어떤 프로그램이든 연결해서 사용 가능
```

```
[Tool 방식]
  Agent A → def calculator(): ...  ← A 안에만 존재
  Agent B → def calculator(): ...  ← B에서 또 만들어야 함

[MCP 방식]
  Calculator MCP 서버 (독립 실행)
    ↑           ↑
  Agent A      Agent B      ← 둘 다 같은 서버에 연결
```

### MCP 서버 실행 위치

```
로컬 MCP 서버:  내 컴퓨터에서 실행 (폐쇄망에서도 가능!)
원격 MCP 서버:  인터넷의 다른 서버에서 실행
```

### MCP의 3가지 기능

```
1. Tools     → 도구 실행 (계산, 검색, DB 조회 등)
2. Resources → 데이터 읽기 (파일, DB 레코드 등)
3. Prompts   → 프롬프트 템플릿 재사용
```

### MCP 아키텍처

```
Host (Claude Code 등)
  └─ Client (MCP 클라이언트)
       └─ Server (MCP 서버 — 도구 제공)
```

### 전송 방식

```
stdio:           프로세스 간 표준 입출력 (로컬, 가장 간단)
SSE:             Server-Sent Events (HTTP 기반)
Streamable-HTTP: HTTP 스트리밍 (최신, 원격 서버에 적합)
```

### 폐쇄망 관점

- MCP는 모델과 무관한 표준 → GLM-4.7에도 연결 가능
- 사내 DB를 MCP 서버로 만들면 어떤 LLM이든 동일하게 연결
- 사내 시스템 연결의 표준화 수단
- stdio 방식은 네트워크 불필요 → 완전한 폐쇄망에서도 동작

---

## Phase 2: 최소 실험

→ `01_mcp_server.py` 참조 (MCP 서버)
→ `02_mcp_client.py` 참조 (MCP 클라이언트)

## Phase 3: 비교 실험

→ `03_tool_vs_mcp.py` 참조

---

## 실험 결과 정리

### MCP 서버/클라이언트 동작 확인 (`01_mcp_server.py` + `02_mcp_client.py`)

- MCP 서버가 3개 도구(calculator, greeting, finance_glossary) 제공
- 클라이언트가 연결 → 도구 목록 조회 → 각 도구 호출 → 결과 수신
- stdio 방식으로 네트워크 없이 로컬에서 동작 확인

### Tool vs MCP 비교 (`03_tool_vs_mcp.py`)

| 비교 항목 | Tool 직접 정의 | MCP 서버 |
|-----------|--------------|----------|
| 재사용 | ❌ Agent마다 다시 정의 | ✅ 한 번 만들면 어디든 연결 |
| 일관성 | ❌ 복사하다 차이 발생 가능 | ✅ 모든 Agent가 동일한 도구 |
| 독립 배포 | ❌ Agent 코드에 포함 | ✅ 도구 업데이트해도 Agent 수정 불필요 |
| 간편함 | ✅ 한 파일에 다 있음 | ❌ 서버/클라이언트 구조, 비동기 필요 |
| 적합한 경우 | 프로토타입, 학습, 단일 Agent | 여러 Agent 공유, 사내 시스템 연결, 팀 간 공유 |

### MCP의 진짜 가치

> **도구와 모델의 분리.**
> MCP 서버를 한 번 만들면 모델을 바꿔도 도구는 그대로 재사용.

### 폐쇄망 적용

```
1. "사내 DB 조회" MCP 서버
2. "사내 문서 검색" MCP 서버
3. "컴플라이언스 검증" MCP 서버

→ GLM-4.7 Agent가 연결 → 나중에 모델 교체해도 MCP 서버 재사용
→ stdio 방식 = 네트워크 불필요 = 완전한 폐쇄망에서도 동작
```

---

## Step 1-6 완료 체크리스트

- [x] MCP가 해결하는 문제 이해 (N×M → N+M)
- [x] Tool vs MCP의 핵심 차이 (코드 내장 vs 별도 서버)
- [x] MCP 서버 직접 구축 (3개 도구: calculator, greeting, finance_glossary)
- [x] MCP 클라이언트로 서버 연결 및 도구 호출
- [x] Tool vs MCP 판단 기준 (프로토타입=Tool, 공유/사내연결=MCP)
- [x] 폐쇄망 적용: stdio 방식, 모델과 도구의 분리
