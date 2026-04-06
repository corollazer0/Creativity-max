# AutoReview — Unit of Work

## Unit 구성

| Unit | 이름 | 기술 스택 | 실행 순서 |
|---|---|---|---|
| Unit AR-1 | AutoReview Backend | Java (Spring Boot) + Python (FastAPI) | 1st (선행) |
| Unit AR-2 | AutoReview Frontend | React / TypeScript | 2nd (후행) |

---

## Unit AR-1: AutoReview Backend

### 책임
- GitLab Webhook 수신 및 트리거 검증
- 비동기 리뷰 파이프라인 (코드 수집 → AI 분석 → 코멘트 작성)
- 리뷰 데이터 DB 저장 (자산화)
- 대시보드 API (이력, 상세, 검색, 통계)
- 설정 관리 API (프로젝트 등록, 토큰, 브랜치 필터, 컨벤션)
- 알림 발송 (아리톡 + SSE)
- Python LLM 분석 서비스

### 기술 스택
| 항목 | 기술 |
|---|---|
| Java Backend | Spring Boot 3.x, MyBatis, @Async |
| Python Backend | FastAPI, LLMClient |
| DB | PostgreSQL (기존 인스턴스, 테이블 추가) |
| 외부 연동 | GitLab REST API, 아리톡 Incoming Webhook |

### 코드 위치 (기존 모노레포)
```
backend-java/src/main/java/com/aidrivenhub/
  domain/autoreview/
    controller/
      AutoReviewWebhookController.java
      AutoReviewProjectController.java
      AutoReviewDashboardController.java
    service/
      AutoReviewWebhookService.java
      AutoReviewAsyncProcessor.java
      AutoReviewAnalysisService.java
      AutoReviewCommentService.java
      AutoReviewNotificationService.java
      AutoReviewProjectService.java
      AutoReviewDashboardService.java
      AutoReviewTokenService.java
    dto/
    entity/
    mapper/
  global/
    client/
      GitlabApiClient.java
      AriTalkWebhookClient.java

backend-python/app/
  api/autoreview_router.py
  service/autoreview/autoreview_service.py
  model/autoreview.py
```

### DB 테이블 (신규)
- `autoreview_projects` — 등록된 GitLab 프로젝트 설정
- `autoreview_requests` — 리뷰 요청 (상태 추적)
- `autoreview_issues` — 개별 이슈 레코드
- `autoreview_feedback` — 👍/👎 피드백
- `autoreview_settings` — 봇 토큰 등 전역 설정

---

## Unit AR-2: AutoReview Frontend

### 책임
- AutoReview 대시보드 (이력 목록, 상세 조회, 통계, 검색)
- 설정 관리 UI (ADMIN 전용)
- 피드백 UI (👍/👎)
- 실시간 알림 (SSE Toast)
- 사이드바 메뉴 추가

### 기술 스택
| 항목 | 기술 |
|---|---|
| Framework | React 18 + TypeScript |
| UI | shadcn/ui (기존 디자인 시스템) |
| 상태 관리 | React hooks + API 호출 |
| 라우팅 | React Router (기존) |

### 코드 위치 (기존 모노레포)
```
frontend/src/
  pages/
    autoreview-dashboard-page.tsx
    autoreview-detail-page.tsx
    autoreview-search-page.tsx
    autoreview-settings-page.tsx
  components/features/autoreview/
    review-list.tsx
    review-detail.tsx
    review-stats.tsx
    review-search.tsx
    issue-card.tsx
    feedback-button.tsx
    project-settings-form.tsx
  lib/api/autoreview.ts
  types/autoreview.ts
```

---

## 실행 순서 및 근거

```
Unit AR-1 (Backend)  ──→  Unit AR-2 (Frontend)  ──→  Build & Test
     1st (선행)                2nd (후행)               3rd (최종)
```

- **Unit AR-1 선행**: API 계약이 확정되어야 Frontend 개발 가능
- **Unit AR-2 후행**: Backend API를 호출하는 페이지/컴포넌트 구현
- **Build & Test**: 전체 통합 테스트
