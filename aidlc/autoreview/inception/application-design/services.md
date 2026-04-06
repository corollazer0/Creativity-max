# AutoReview — Services

## 1. Java Backend Services

### 1.1 AutoReviewWebhookService
- **책임**: GitLab Webhook 수신 처리, 트리거 조건 검증, 비동기 리뷰 요청 생성
- **의존**: AutoReviewProjectMapper, AutoReviewRequestMapper, AutoReviewAsyncProcessor
- **오케스트레이션**:
  - handleWebhook: Webhook Secret 검증 → project_id 매칭 → 라벨(`AI-REVIEW-REQ`) 확인 → 브랜치 필터 확인 → 활성화 상태 확인 → ReviewRequest(PENDING) DB 저장 → AsyncProcessor에 비동기 위임 → 202 Accepted 반환

### 1.2 AutoReviewAsyncProcessor
- **책임**: 비동기 리뷰 파이프라인 실행 (코드 수집 → AI 분석 → 코멘트 작성 → 알림)
- **의존**: GitlabApiClient, AutoReviewAnalysisService, AutoReviewCommentService, AutoReviewNotificationService, AutoReviewRequestMapper, AutoReviewIssueMapper
- **오케스트레이션**:
  - processReview: 상태 PROCESSING 업데이트 → GitLab API로 MR Diff + 원본 파일 수집 → 대용량 체크 → AutoReviewAnalysisService.analyze() 호출 → 이슈 목록 DB 저장 → AutoReviewCommentService.postComments() → AutoReviewNotificationService.notify() → 상태 COMPLETED 업데이트
  - **재시도**: LLM/GitLab API 실패 시 최대 3회 exponential backoff, 최종 실패 시 FAILED + 관리자 알림

### 1.3 AutoReviewAnalysisService
- **책임**: Python LLM 서비스 호출, 응답 파싱
- **의존**: RestTemplate (Python 내부 API 호출), AutoReviewProjectMapper (컨벤션 가이드 조회)
- **오케스트레이션**:
  - analyze: 프로젝트 컨벤션 가이드 조회 → Python `/internal/llm/autoreview` POST 호출 → JSON 응답 파싱 → List\<ReviewIssue\> 반환

### 1.4 AutoReviewCommentService
- **책임**: GitLab MR에 코멘트 작성 (요약 Note + Inline Discussion)
- **의존**: GitlabApiClient
- **오케스트레이션**:
  - postComments: 이슈 목록으로 요약 Markdown 생성 → POST Note (요약) → Critical/Warning 이슈에 대해 POST Discussion (Inline)

### 1.5 AutoReviewNotificationService
- **책임**: 아리톡 Webhook 알림 + 플랫폼 SSE 알림 발송
- **의존**: AriTalkWebhookClient, SseProxyService
- **오케스트레이션**:
  - notify: 아리톡 요약 알림 발송 (MR 제목 + 이슈 개수/심각도 + 링크) → SSE 이벤트 발송 (Toast 알림)

### 1.6 AutoReviewProjectService
- **책임**: AutoReview 프로젝트 등록/설정 CRUD
- **의존**: AutoReviewProjectMapper
- **오케스트레이션**:
  - register: 프로젝트 정보 저장 → Webhook Secret 생성/저장
  - updateSettings: ON/OFF, 브랜치 필터, 컨벤션 가이드 업데이트

### 1.7 AutoReviewDashboardService
- **책임**: 리뷰 이력 조회, 상세 조회, 검색, 통계
- **의존**: AutoReviewRequestMapper, AutoReviewIssueMapper, AutoReviewFeedbackMapper
- **오케스트레이션**:
  - listReviews: 프로젝트 멤버 권한 확인 → 리뷰 목록 페이징 조회
  - getDetail: 리뷰 상세 + 이슈 목록 + 피드백 상태 조회
  - getStats: 기간별 집계 쿼리 실행
  - search: 키워드 + 필터 기반 검색

### 1.8 AutoReviewTokenService
- **책임**: ai-review-bot PAT 관리 (암호화 저장/조회)
- **의존**: AutoReviewSettingsMapper, AES256Encryptor (기존 암호화 유틸 재사용)

---

## 2. Python Backend Services

### 2.1 AutoReviewPythonService
- **책임**: 코드 분석 프롬프트 구성, LLM 호출, JSON 응답 파싱
- **의존**: LLMClient, PromptBuilder
- **오케스트레이션**:
  - analyze: 컨벤션 가이드 유무 판별 → 프롬프트 구성 (시스템 프롬프트 + 코드 Diff + 컨벤션) → LLM 호출 → JSON 응답 파싱 (이슈 목록: 파일, 라인, 심각도, 카테고리, 설명, 제안)

---

## 3. External Clients

### 3.1 GitlabApiClient (Java)
- **책임**: GitLab REST API 호출 (MR Diff 조회, 파일 조회, Note 작성, Discussion 작성)
- **인증**: ai-review-bot PAT (AutoReviewTokenService에서 복호화 조회)

### 3.2 AriTalkWebhookClient (Java)
- **책임**: 아리톡 Incoming Webhook 호출
- **인증**: Webhook URL (AutoReview 설정에서 관리)
