# AutoReview — Component Dependencies

## 1. Java Backend 내부 의존성

```
+---------------------------+     +---------------------------+
| AutoReviewWebhookCtrl     |     | AutoReviewProjectCtrl     |
+------------+--------------+     | (ADMIN)                   |
             |                    +------------+--------------+
             v                                 |
+------------+--------------+                  v
| AutoReviewWebhookService  |    +------------+--------------+
+------------+--------------+    | AutoReviewProjectService  |
             |                   +------------+--------------+
             v                                 |
+------------+--------------+                  v
| AutoReviewAsyncProcessor  |    AutoReviewProjectMapper
+---+--------+--------+----+    AutoReviewSettingsMapper
    |        |        |
    v        v        v
 Gitlab   Analysis  Comment     +---------------------------+
 ApiClient Service  Service     | AutoReviewDashboardCtrl   |
              |        |        +------------+--------------+
              v        v                     |
           Python   Gitlab                   v
           /llm/    ApiClient   +------------+--------------+
           auto-                | AutoReviewDashboardService|
           review               +---+--------+--------+----+
                                    |        |        |
    +---------------------------+   v        v        v
    | AutoReviewNotificationSvc |  Request  Issue   Feedback
    +---+-----------+-----------+  Mapper   Mapper  Mapper
        |           |
        v           v
    AriTalk     SseProxy
    Webhook     Service
    Client      (기존)
```

## 2. 외부 시스템 연동

```
+-------------------+          +-------------------+
|   GitLab Server   |          |   아리톡 서버     |
+--------+----------+          +--------+----------+
         ^                              ^
         |                              |
    Webhook    REST API            Incoming
    (inbound)  (outbound)          Webhook
         |         |                    |
         v         v                    v
+--------+---------+----------+---------+----------+
|              Java Backend (ai-driven-hub)        |
|  +------------------+  +---------------------+   |
|  | WebhookController|  | GitlabApiClient     |   |
|  +------------------+  +---------------------+   |
|  | AsyncProcessor   |  | AriTalkWebhookClient|   |
|  +--------+---------+  +---------------------+   |
|           |                                       |
|           v                                       |
|  +--------+---------+                             |
|  | AnalysisService  +---> Python Backend          |
|  +------------------+     POST /internal/llm/     |
|                           autoreview              |
+--------------------------------------------------+
         |
         v
+--------+---------+
|   PostgreSQL DB  |
|  (기존 DB 확장)  |
+------------------+
```

## 3. 의존성 매트릭스

| Component | GitlabApiClient | AriTalkClient | SseProxyService | Python LLM | DB Mapper |
|---|---|---|---|---|---|
| WebhookService | - | - | - | - | O (Project, Request) |
| AsyncProcessor | O | - | - | - | O (Request, Issue) |
| AnalysisService | - | - | - | O | O (Project) |
| CommentService | O | - | - | - | - |
| NotificationService | - | O | O | - | - |
| ProjectService | - | - | - | - | O (Project, Settings) |
| DashboardService | - | - | - | - | O (Request, Issue, Feedback) |
| TokenService | - | - | - | - | O (Settings) |

## 4. 기존 컴포넌트 재사용

| 기존 컴포넌트 | AutoReview에서의 용도 |
|---|---|
| SseProxyService | 플랫폼 내 실시간 알림 (Toast) |
| JwtTokenProvider / AuthUser | API 인증/인가 |
| AES256Encryptor | 봇 토큰 암호화 저장 |
| 기존 DB 연결 설정 | 동일 PostgreSQL 인스턴스 사용 |
