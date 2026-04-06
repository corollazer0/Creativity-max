# AutoReview — Unit of Work Story Map

## Story → Unit 매핑

| Story ID | 제목 | Priority | Unit AR-1 (Backend) | Unit AR-2 (Frontend) |
|---|---|---|---|---|
| US-AR-01-01 | GitLab 프로젝트 등록 | Must | O (API) | O (설정 UI) |
| US-AR-01-02 | GitLab 봇 토큰 관리 | Must | O (API + 암호화) | O (설정 UI) |
| US-AR-01-03 | 프로젝트별 설정 관리 | Must | O (API) | O (설정 UI) |
| US-AR-02-01 | GitLab Webhook 수신 | Must | O (Webhook + 검증) | — |
| US-AR-02-02 | 코드 수집 및 AI 분석 | Must | O (GitLab API + Python LLM) | — |
| US-AR-02-03 | GitLab MR 코멘트 자동 작성 | Must | O (GitLab API) | — |
| US-AR-02-04 | 비동기 처리 및 재시도 | Must | O (@Async + 재시도) | — |
| US-AR-03-01 | 리뷰 이력 목록 | Must | O (API) | O (대시보드) |
| US-AR-03-02 | 리뷰 상세 조회 | Must | O (API) | O (상세 페이지) |
| US-AR-03-03 | 통계 대시보드 | Should | O (API) | O (차트) |
| US-AR-03-04 | 리뷰 검색 | Should | O (API) | O (검색 UI) |
| US-AR-03-05 | 리뷰 피드백 | Should | O (API) | O (👍/👎 버튼) |
| US-AR-04-01 | 아리톡 알림 | Must | O (Webhook 호출) | — |
| US-AR-04-02 | 플랫폼 내 실시간 알림 | Should | O (SSE 이벤트) | O (Toast) |

## Unit별 Story 요약

| Unit | Must | Should | Total |
|---|---|---|---|
| Unit AR-1 (Backend) | 10 | 4 | 14 |
| Unit AR-2 (Frontend) | 5 | 4 | 9 |

> Unit AR-2의 Story 수가 적은 이유: Epic-AR-02 (Webhook/AI 파이프라인)는 순수 Backend 로직이므로 Frontend 관여 없음.

## Construction Phase Stage 매핑

| Unit | Functional Design | NFR Requirements | Code Generation |
|---|---|---|---|
| Unit AR-1 (Backend) | EXECUTE | EXECUTE | EXECUTE |
| Unit AR-2 (Frontend) | EXECUTE | SKIP | EXECUTE |
