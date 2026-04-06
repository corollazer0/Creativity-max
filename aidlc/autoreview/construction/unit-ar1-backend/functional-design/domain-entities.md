# Unit AR-1 (Backend) — Domain Entities

## 1. DB 테이블 설계

### 1.1 autoreview_settings (전역 설정)

```sql
CREATE TABLE autoreview_settings (
    id          BIGSERIAL PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_val TEXT NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);
-- setting_key 예: 'bot_token' (AES-256 암호화), 'bot_gitlab_url'
```

### 1.2 autoreview_projects (프로젝트 등록)

```sql
CREATE TABLE autoreview_projects (
    id                BIGSERIAL PRIMARY KEY,
    gitlab_project_id BIGINT NOT NULL UNIQUE,
    gitlab_project_url VARCHAR(500) NOT NULL,
    project_name      VARCHAR(200) NOT NULL,
    webhook_secret    VARCHAR(200) NOT NULL,
    aritalk_webhook_url VARCHAR(500),
    branch_pattern    VARCHAR(500) DEFAULT '*',
    convention_guide  TEXT,
    enabled           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### 1.3 autoreview_requests (리뷰 요청)

```sql
CREATE TABLE autoreview_requests (
    id                  BIGSERIAL PRIMARY KEY,
    project_id          BIGINT NOT NULL REFERENCES autoreview_projects(id),
    gitlab_mr_iid       BIGINT NOT NULL,
    mr_title            VARCHAR(500) NOT NULL,
    mr_url              VARCHAR(500) NOT NULL,
    mr_author           VARCHAR(200) NOT NULL,
    source_branch       VARCHAR(200) NOT NULL,
    target_branch       VARCHAR(200) NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    -- PENDING, PROCESSING, COMPLETED, FAILED
    retry_count         INT NOT NULL DEFAULT 0,
    summary_note        TEXT,
    error_message       TEXT,
    issue_count         INT DEFAULT 0,
    critical_count      INT DEFAULT 0,
    warning_count       INT DEFAULT 0,
    info_count          INT DEFAULT 0,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    completed_at        TIMESTAMP,
    UNIQUE(project_id, gitlab_mr_iid)
);

CREATE INDEX idx_ar_requests_project_status ON autoreview_requests(project_id, status);
CREATE INDEX idx_ar_requests_created ON autoreview_requests(created_at DESC);
```

### 1.4 autoreview_issues (개별 이슈)

```sql
CREATE TABLE autoreview_issues (
    id              BIGSERIAL PRIMARY KEY,
    request_id      BIGINT NOT NULL REFERENCES autoreview_requests(id) ON DELETE CASCADE,
    file_path       VARCHAR(500) NOT NULL,
    line_number     INT,
    severity        VARCHAR(20) NOT NULL,
    -- CRITICAL, WARNING, INFO
    category        VARCHAR(20) NOT NULL,
    -- CONVENTION, BUG, SECURITY, PERFORMANCE
    description     TEXT NOT NULL,
    suggestion      TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ar_issues_request ON autoreview_issues(request_id);
```

### 1.5 autoreview_feedback (피드백)

```sql
CREATE TABLE autoreview_feedback (
    id          BIGSERIAL PRIMARY KEY,
    issue_id    BIGINT NOT NULL REFERENCES autoreview_issues(id) ON DELETE CASCADE,
    user_id     BIGINT NOT NULL,
    feedback    VARCHAR(10) NOT NULL,
    -- 'up' or 'down'
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(issue_id, user_id)
);
```

---

## 2. Java DTOs

### 2.1 Webhook DTOs

```java
// GitLab Webhook Payload
public record GitlabWebhookPayload(
    @JsonProperty("object_kind") String objectKind,
    @JsonProperty("object_attributes") ObjectAttributes objectAttributes,
    Project project,
    List<Label> labels
) {}

public record ObjectAttributes(
    Long iid, String action, String title, String url,
    @JsonProperty("target_branch") String targetBranch,
    @JsonProperty("source_branch") String sourceBranch,
    Author author
) {}

public record Author(String username, String name) {}
public record Project(Long id, String name, @JsonProperty("web_url") String webUrl) {}
public record Label(String title) {}
```

### 2.2 Project DTOs

```java
public record AutoReviewProjectRequest(
    String gitlabProjectUrl, Long gitlabProjectId,
    String projectName, String webhookSecret, String ariTalkWebhookUrl
) {}

public record AutoReviewProjectUpdateRequest(
    Boolean enabled, String branchPattern,
    String conventionGuide, String ariTalkWebhookUrl
) {}

public record AutoReviewProjectResponse(
    Long id, Long gitlabProjectId, String gitlabProjectUrl,
    String projectName, Boolean enabled, String branchPattern,
    boolean hasConventionGuide, String ariTalkWebhookUrl,
    LocalDateTime createdAt
) {}
```

### 2.3 Review DTOs

```java
public record ReviewSummaryResponse(
    Long id, String mrTitle, String mrUrl, String mrAuthor,
    String status, int issueCount,
    int criticalCount, int warningCount, int infoCount,
    LocalDateTime createdAt, LocalDateTime completedAt
) {}

public record ReviewDetailResponse(
    Long id, String mrTitle, String mrUrl, String mrAuthor,
    String sourceBranch, String targetBranch,
    String status, String summaryNote,
    List<ReviewIssueResponse> issues,
    LocalDateTime createdAt, LocalDateTime completedAt
) {}

public record ReviewIssueResponse(
    Long id, String filePath, Integer lineNumber,
    String severity, String category,
    String description, String suggestion,
    String feedback  // null, "up", "down"
) {}

public record FeedbackRequest(String feedback) {}

public record ReviewStatsResponse(
    int totalReviews, int totalIssues,
    Map<String, Integer> bySeverity,
    Map<String, Integer> byCategory,
    List<DailyCount> dailyCounts
) {}

public record DailyCount(String date, int count) {}
```

---

## 3. Python DTOs

```python
class AutoReviewRequest(BaseModel):
    code_diff: str
    source_code: str | None = None
    convention_guide: str | None = None

class ReviewIssueDto(BaseModel):
    file_path: str
    line_number: int | None = None
    severity: str   # CRITICAL, WARNING, INFO
    category: str   # CONVENTION, BUG, SECURITY, PERFORMANCE
    description: str
    suggestion: str

class AutoReviewResponse(BaseModel):
    issues: list[ReviewIssueDto]
    summary: str
```
