# AutoReview — Component Methods

## 1. Java Backend

### AutoReviewWebhookController
```java
@PostMapping("/api/autoreview/webhook/gitlab")
ResponseEntity<Void> handleGitlabWebhook(
    @RequestHeader("X-Gitlab-Token") String token,
    @RequestBody GitlabWebhookPayload payload)

// → 202 Accepted (비동기 처리)
```

### AutoReviewProjectController (ADMIN only)
```java
@GetMapping("/api/autoreview/projects")
ResponseEntity<List<AutoReviewProjectResponse>> listProjects()

@PostMapping("/api/autoreview/projects")
ResponseEntity<AutoReviewProjectResponse> registerProject(
    @RequestBody AutoReviewProjectRequest request)

@PutMapping("/api/autoreview/projects/{id}")
ResponseEntity<AutoReviewProjectResponse> updateProject(
    @PathVariable Long id, @RequestBody AutoReviewProjectUpdateRequest request)

@DeleteMapping("/api/autoreview/projects/{id}")
ResponseEntity<Void> deleteProject(@PathVariable Long id)

@PutMapping("/api/autoreview/settings/token")
ResponseEntity<Void> updateBotToken(@RequestBody BotTokenRequest request)
```

### AutoReviewDashboardController
```java
@GetMapping("/api/autoreview/reviews")
ResponseEntity<PageResponse<ReviewSummaryResponse>> listReviews(
    @RequestParam Long projectId, @RequestParam int page, @RequestParam int size)

@GetMapping("/api/autoreview/reviews/{id}")
ResponseEntity<ReviewDetailResponse> getReviewDetail(@PathVariable Long id)

@GetMapping("/api/autoreview/reviews/search")
ResponseEntity<PageResponse<ReviewSummaryResponse>> searchReviews(
    @RequestParam String keyword, @RequestParam(required=false) Long projectId,
    @RequestParam(required=false) String severity, @RequestParam(required=false) String category)

@GetMapping("/api/autoreview/stats")
ResponseEntity<ReviewStatsResponse> getStats(
    @RequestParam Long projectId, @RequestParam String startDate, @RequestParam String endDate)

@PostMapping("/api/autoreview/reviews/{reviewId}/issues/{issueId}/feedback")
ResponseEntity<Void> submitFeedback(
    @PathVariable Long reviewId, @PathVariable Long issueId,
    @RequestBody FeedbackRequest request, @AuthUser JwtClaims claims)
```

### AutoReviewWebhookService
```java
void handleWebhook(String secretToken, GitlabWebhookPayload payload)
```

### AutoReviewAsyncProcessor
```java
@Async
void processReview(Long reviewRequestId)
```

### AutoReviewAnalysisService
```java
List<ReviewIssue> analyze(String codeDiff, String sourceCode, String conventionGuide)
```

### AutoReviewCommentService
```java
void postComments(Long gitlabProjectId, Long mrIid, List<ReviewIssue> issues, String botToken)
```

### AutoReviewNotificationService
```java
void notify(ReviewRequest request, List<ReviewIssue> issues)
```

---

## 2. Python Backend

### autoreview_router
```python
@router.post("/autoreview")
async def analyze_code(body: AutoReviewRequest) -> AutoReviewResponse
```

### AutoReviewPythonService
```python
async def analyze(code_diff: str, source_code: str, convention_guide: str | None) -> list[ReviewIssueDto]
```

---

## 3. Key DTOs

### Java
```java
// Webhook
record GitlabWebhookPayload(String objectKind, ObjectAttributes objectAttributes, Project project, List<Label> labels)
record ObjectAttributes(Long iid, String action, String targetBranch, String sourceBranch, String title, String url, Author author)

// Project Settings
record AutoReviewProjectRequest(String gitlabProjectUrl, Long gitlabProjectId, String webhookSecret, String ariTalkWebhookUrl)
record AutoReviewProjectUpdateRequest(Boolean enabled, String branchPattern, String conventionGuide, String ariTalkWebhookUrl)

// Review
record ReviewSummaryResponse(Long id, String mrTitle, String mrUrl, LocalDateTime reviewedAt, int issueCount, Map<String,Integer> severityCounts, String status)
record ReviewDetailResponse(Long id, String mrTitle, String mrUrl, LocalDateTime reviewedAt, String summaryNote, List<ReviewIssueResponse> issues)
record ReviewIssueResponse(Long id, String filePath, Integer lineNumber, String severity, String category, String description, String suggestion, String feedback)

// Feedback
record FeedbackRequest(String feedback) // "up" or "down"

// Stats
record ReviewStatsResponse(int totalReviews, Map<String,Integer> bySeverity, Map<String,Integer> byCategory, List<DailyCount> dailyCounts)
```

### Python
```python
class AutoReviewRequest(BaseModel):
    code_diff: str
    source_code: str | None = None
    convention_guide: str | None = None

class ReviewIssueDto(BaseModel):
    file_path: str
    line_number: int | None = None
    severity: str  # CRITICAL, WARNING, INFO
    category: str  # CONVENTION, BUG, SECURITY, PERFORMANCE
    description: str
    suggestion: str

class AutoReviewResponse(BaseModel):
    issues: list[ReviewIssueDto]
    summary: str
```
