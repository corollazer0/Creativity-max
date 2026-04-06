# AutoReview — Unit of Work Dependencies

## Unit 의존성 매트릭스

| Unit | Unit AR-1 (Backend) | Unit AR-2 (Frontend) |
|---|---|---|
| **Unit AR-1 (Backend)** | — | — |
| **Unit AR-2 (Frontend)** | O (API 호출) | — |

- Unit AR-2 → Unit AR-1: Frontend가 Backend API를 호출 (REST)
- Unit AR-1은 독립적 (외부 시스템만 의존: GitLab, 아리톡, Python LLM)

## 기존 시스템 의존성

| Unit | 기존 컴포넌트 의존 |
|---|---|
| Unit AR-1 | SseProxyService, JwtTokenProvider, AES256Encryptor, PostgreSQL, Python LLMClient |
| Unit AR-2 | 기존 Layout, Sidebar, Router, shadcn/ui, useSSE hook |

## 통합 포인트

| 통합 포인트 | 설명 | Unit |
|---|---|---|
| DB 스키마 | 기존 init.sql에 AutoReview 테이블 추가 | AR-1 |
| 사이드바 메뉴 | 기존 Sidebar에 "AutoReview" 메뉴 항목 추가 | AR-2 |
| 라우터 | 기존 React Router에 /autoreview/* 라우트 추가 | AR-2 |
| SSE 이벤트 | 기존 SseProxyService에 AutoReview 이벤트 타입 추가 | AR-1 + AR-2 |
| Python Router | 기존 llm_router에 /autoreview 엔드포인트 추가 | AR-1 |
