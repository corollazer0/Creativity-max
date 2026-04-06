# AutoReview — Components

## 1. Java Backend Components (기존 ai-driven-hub에 추가)

### 1.1 autoreview (AutoReview 도메인)
- **책임**: GitLab Webhook 수신, 리뷰 요청 비동기 처리, 리뷰 데이터 CRUD, 설정 관리, 알림 발송
- **레이어**: Controller → Service → Mapper(MyBatis) + Entity
- **주요 인터페이스**:
  - `POST /api/autoreview/webhook/gitlab` — GitLab MR Webhook 수신
  - `GET /api/autoreview/reviews` — 리뷰 이력 목록 (프로젝트 멤버 제한)
  - `GET /api/autoreview/reviews/{id}` — 리뷰 상세 조회
  - `POST /api/autoreview/reviews/{reviewId}/issues/{issueId}/feedback` — 이슈 피드백 (👍/👎)
  - `GET /api/autoreview/reviews/search` — 리뷰 검색
  - `GET /api/autoreview/stats` — 통계 데이터 조회
  - `GET /api/autoreview/projects` — 등록된 프로젝트 목록 (ADMIN)
  - `POST /api/autoreview/projects` — 프로젝트 등록 (ADMIN)
  - `PUT /api/autoreview/projects/{id}` — 프로젝트 설정 수정 (ADMIN)
  - `DELETE /api/autoreview/projects/{id}` — 프로젝트 삭제 (ADMIN)
  - `PUT /api/autoreview/settings/token` — 봇 토큰 등록/갱신 (ADMIN)

---

## 2. Python Backend Components (기존 ai-driven-hub에 추가)

### 2.1 autoreview (AI 분석 서비스)
- **책임**: 코드 분석 프롬프트 구성, LLM 호출, 응답 파싱 (JSON 구조화)
- **주요 인터페이스**:
  - `POST /internal/llm/autoreview` — 코드 분석 요청 (동기, JSON 응답)

---

## 3. Frontend Components (기존 ai-driven-hub에 추가)

### 3.1 AutoReview Pages
| Component | Route | 설명 |
|---|---|---|
| AutoReviewDashboardPage | /autoreview | 리뷰 이력 목록 + 통계 요약 |
| AutoReviewDetailPage | /autoreview/reviews/:id | 리뷰 상세 (이슈 목록 + Diff) |
| AutoReviewSearchPage | /autoreview/search | 리뷰 검색 |
| AutoReviewSettingsPage | /autoreview/settings | 프로젝트 등록/설정 (ADMIN) |
