# Unit AR-1 (Backend) — Business Logic Model

## 1. Webhook 수신 흐름

### 1.1 AutoReviewWebhookService.handleWebhook()

```
입력: secretToken (X-Gitlab-Token 헤더), GitlabWebhookPayload
출력: void (202 Accepted)

1. objectKind == "merge_request" 확인 → 아니면 무시
2. action ∈ {"open", "update"} 확인 → 아니면 무시
3. labels에 "AI-REVIEW-REQ" 포함 확인 → 없으면 무시
4. payload.project.id로 autoreview_projects 조회
   → 미등록 프로젝트면 무시
5. project.enabled == true 확인 → 비활성이면 무시
6. project.webhook_secret == secretToken 확인 → 불일치면 401
7. target_branch가 project.branch_pattern에 매칭 확인
   → 패턴: 쉼표 구분, glob 매칭 (*, ?)
   → 불일치면 무시
8. autoreview_requests에 (project_id, gitlab_mr_iid) 중복 확인
   → 이미 PENDING/PROCESSING이면 무시
   → COMPLETED/FAILED면 새 요청 생성 (재리뷰)
9. ReviewRequest(PENDING) DB 저장
10. AutoReviewAsyncProcessor.processReview(requestId) 비동기 호출
```

### 1.2 브랜치 패턴 매칭 로직

```
입력: targetBranch (String), branchPattern (String)
출력: boolean

1. branchPattern을 쉼표로 split → 패턴 목록
2. 각 패턴 trim
3. 패턴이 "*"이면 → true (전체 허용)
4. 패턴에 "*" 포함 시 glob → regex 변환 (* → .*)
5. targetBranch가 하나라도 매칭되면 → true
6. 모두 불일치 → false
```

---

## 2. 비동기 리뷰 파이프라인

### 2.1 AutoReviewAsyncProcessor.processReview()

```
입력: reviewRequestId (Long)
출력: void (비동기)

1. ReviewRequest 조회 → 상태 PROCESSING 업데이트
2. 봇 토큰 복호화 조회 (AutoReviewTokenService)
3. GitLab API로 MR Diff 조회
   → GET /api/v4/projects/:id/merge_requests/:iid/changes
4. 대용량 체크:
   → 변경 파일 수 > 50 또는 총 Diff 라인 > 5000이면
   → 요약 모드 플래그 설정
5. 변경 파일별 원본 소스 조회 (선택적, 요약 모드 아닐 때)
   → GET /api/v4/projects/:id/repository/files/:path/raw?ref=:branch
6. 프로젝트 컨벤션 가이드 조회 (autoreview_projects.convention_guide)
7. AutoReviewAnalysisService.analyze(codeDiff, sourceCode, conventionGuide) 호출
8. 반환된 이슈 목록 → autoreview_issues 일괄 저장
9. 이슈 카운트 집계 → autoreview_requests 업데이트
10. AutoReviewCommentService.postComments() 호출
11. AutoReviewNotificationService.notify() 호출
12. 상태 COMPLETED + completed_at 업데이트

예외 처리:
- LLM/GitLab API 실패 시 → retry_count 증가
- retry_count < 3 → exponential backoff 후 재시도 (2^n * 1초)
- retry_count >= 3 → 상태 FAILED + error_message 저장 + 관리자 알림
```

---

## 3. AI 분석

### 3.1 AutoReviewAnalysisService.analyze() (Java)

```
입력: codeDiff, sourceCode, conventionGuide
출력: List<ReviewIssue>

1. Python 내부 API 호출: POST /internal/llm/autoreview
   Body: { code_diff, source_code, convention_guide }
2. 응답 JSON 파싱 → List<ReviewIssue>
3. 반환
```

### 3.2 AutoReviewPythonService.analyze() (Python)

```
입력: code_diff, source_code, convention_guide (nullable)
출력: AutoReviewResponse (issues + summary)

1. 시스템 프롬프트 구성:
   - 기본: "당신은 시니어 코드 리뷰어입니다. 다음 코드 변경사항을 분석하세요."
   - 분석 항목: 코딩 컨벤션, 잠재적 버그, 보안 취약점, 성능 이슈
   - 심각도: CRITICAL / WARNING / INFO
   - 카테고리: CONVENTION / BUG / SECURITY / PERFORMANCE
   - 응답 포맷: JSON (issues 배열 + summary)
2. convention_guide가 있으면 → 시스템 프롬프트에 추가
   "다음은 이 프로젝트의 코딩 컨벤션입니다:\n{convention_guide}"
3. convention_guide가 없으면 → 일반 best practice 적용
4. 사용자 프롬프트: code_diff + source_code (있으면)
5. LLMClient.chat() 호출 (동기, JSON mode)
6. 응답 파싱 → AutoReviewResponse 반환
```

---

## 4. GitLab 코멘트 작성

### 4.1 AutoReviewCommentService.postComments()

```
입력: gitlabProjectId, mrIid, issues, botToken
출력: void

1. 요약 Note Markdown 생성:
   "🤖 **AutoReview** 분석 완료\n\n"
   "| 심각도 | 건수 |\n|---|---|\n"
   "| 🔴 Critical | {n} |\n| 🟡 Warning | {n} |\n| 🔵 Info | {n} |\n\n"
   + 이슈별 요약 (파일명 + 설명 1줄)

2. POST /api/v4/projects/:id/merge_requests/:iid/notes
   Header: PRIVATE-TOKEN: {botToken}
   Body: { body: summaryMarkdown }

3. Critical/Warning 이슈에 대해 Inline Discussion 생성:
   각 이슈별:
   POST /api/v4/projects/:id/merge_requests/:iid/discussions
   Body: {
     body: "🤖 **AutoReview** [{severity}] {description}\n\n💡 {suggestion}",
     position: {
       base_sha, start_sha, head_sha,
       position_type: "text",
       new_path: issue.filePath,
       new_line: issue.lineNumber
     }
   }
   → lineNumber가 null이면 Inline 생략 (요약 Note에만 포함)
```

---

## 5. 알림

### 5.1 AutoReviewNotificationService.notify()

```
입력: ReviewRequest, List<ReviewIssue>
출력: void

1. 아리톡 알림:
   프로젝트의 aritalk_webhook_url이 있으면:
   POST {aritalk_webhook_url}
   Body: {
     text: "🤖 AutoReview 완료\n"
           "MR: {mr_title}\n"
           "🔴 Critical: {n} | 🟡 Warning: {n} | 🔵 Info: {n}\n"
           "👉 {플랫폼 대시보드 링크}"
   }
   → 이슈 0건이면: "✅ 이슈 없음"

2. 플랫폼 SSE 알림:
   SseProxyService를 통해 MR 작성자에게 이벤트 발송
   이벤트 타입: "autoreview"
   데이터: { reviewId, mrTitle, issueCount, severityCounts }
```

---

## 6. 대시보드 서비스

### 6.1 AutoReviewDashboardService

```
listReviews(projectId, userId, page, size):
  1. 사용자가 해당 프로젝트 멤버인지 확인 (기존 project_members 테이블 조회)
     → 멤버 아니면 403
  2. autoreview_requests WHERE project_id = ? ORDER BY created_at DESC
  3. 페이징 반환

getDetail(reviewId, userId):
  1. reviewRequest 조회 → project_id 확인 → 멤버 권한 확인
  2. autoreview_issues WHERE request_id = ? 조회
  3. autoreview_feedback WHERE issue_id IN (...) AND user_id = ? 조회
  4. 이슈별 피드백 상태 매핑 후 반환

search(keyword, projectId, severity, category, userId, page, size):
  1. 멤버 권한 확인
  2. autoreview_issues JOIN autoreview_requests
     WHERE (description ILIKE %keyword% OR file_path ILIKE %keyword% OR mr_title ILIKE %keyword%)
     AND 필터 조건
  3. 페이징 반환

getStats(projectId, startDate, endDate, userId):
  1. 멤버 권한 확인
  2. 기간별 리뷰 건수: GROUP BY DATE(created_at)
  3. 심각도별 집계: GROUP BY severity
  4. 카테고리별 집계: GROUP BY category
  5. ReviewStatsResponse 반환
```

---

## 7. 설정 관리

### 7.1 AutoReviewProjectService

```
register(request, adminUserId):
  1. gitlabProjectId 중복 확인
  2. autoreview_projects INSERT
  3. 반환

updateSettings(projectId, request):
  1. 프로젝트 존재 확인
  2. 변경 필드만 UPDATE
  3. 반환

delete(projectId):
  1. 관련 requests/issues/feedback CASCADE 삭제
  2. autoreview_projects DELETE

updateBotToken(tokenRequest):
  1. AES-256 암호화
  2. autoreview_settings UPSERT (key='bot_token')
```
