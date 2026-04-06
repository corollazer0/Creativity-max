# Unit AR-2 (Frontend) — Frontend Components

> 기존 ai-driven-hub의 MainLayout, Sidebar, shadcn/ui 패턴을 따릅니다.

---

## 1. 라우팅 및 메뉴 통합

### 1.1 사이드바 메뉴 추가
```
기존 Sidebar items에 추가:
  - AutoReview (/autoreview) — 아이콘: Bot 또는 CodeReview
    - [ADMIN만] 설정 (/autoreview/settings)
```

### 1.2 라우트 추가
```
/autoreview                → AutoReviewDashboardPage (MainLayout)
/autoreview/reviews/:id    → AutoReviewDetailPage (MainLayout)
/autoreview/search         → AutoReviewSearchPage (MainLayout)
/autoreview/settings       → AutoReviewSettingsPage (AdminLayout, AdminGuard)
```

---

## 2. Pages

### 2.1 AutoReviewDashboardPage (`/autoreview`)

```
구조:
  ┌─────────────────────────────────────────┐
  │ h1: AutoReview                          │
  ├─────────────────────────────────────────┤
  │ [프로젝트 선택 드롭다운]                │
  ├─────────────────────────────────────────┤
  │ 통계 요약 카드 (3개)                    │
  │ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
  │ │ 총 리뷰  │ │ Critical │ │ Warning  │ │
  │ │   42건   │ │   5건    │ │   18건   │ │
  │ └──────────┘ └──────────┘ └──────────┘ │
  ├─────────────────────────────────────────┤
  │ Tabs: [리뷰 이력] [통계]               │
  ├─────────────────────────────────────────┤
  │ 리뷰 이력 탭:                           │
  │ ┌─────────────────────────────────────┐ │
  │ │ MR 제목 | 상태 | 이슈 | 날짜       │ │
  │ │ ─────────────────────────────────── │ │
  │ │ feat: 로그인 개선 | ✅ | 🔴2 🟡3  │ │
  │ │ fix: NPE 수정     | ✅ | 🔵1      │ │
  │ └─────────────────────────────────────┘ │
  │ [Pagination]                            │
  ├─────────────────────────────────────────┤
  │ 통계 탭:                                │
  │ ┌──────────────────┐ ┌───────────────┐ │
  │ │ 일별 리뷰 차트   │ │ 심각도 분포   │ │
  │ │ (Line Chart)     │ │ (Pie Chart)   │ │
  │ └──────────────────┘ └───────────────┘ │
  │ ┌──────────────────────────────────────┐│
  │ │ 카테고리별 분포 (Bar Chart)          ││
  │ └──────────────────────────────────────┘│
  └─────────────────────────────────────────┘

Props: 없음 (페이지 컴포넌트)
State:
  selectedProjectId: number | null
  activeTab: 'history' | 'stats'
  reviews: ReviewSummary[]
  stats: ReviewStats | null
  page: number
  totalPages: number
  loading: boolean

API 호출:
  GET /api/autoreview/reviews?projectId={id}&page={n}&size=20
  GET /api/autoreview/stats?projectId={id}&startDate={}&endDate={}
```

### 2.2 AutoReviewDetailPage (`/autoreview/reviews/:id`)

```
구조:
  ┌─────────────────────────────────────────┐
  │ ← 뒤로가기  |  MR 제목                 │
  │ 상태 배지 | 날짜 | [GitLab MR 링크 →]  │
  ├─────────────────────────────────────────┤
  │ 브랜치: source → target                 │
  │ 작성자: username                        │
  ├─────────────────────────────────────────┤
  │ 요약 Note (Markdown 렌더링)             │
  ├─────────────────────────────────────────┤
  │ 이슈 목록 (필터: 심각도, 카테고리)      │
  │ ┌─────────────────────────────────────┐ │
  │ │ 🔴 CRITICAL | BUG                  │ │
  │ │ file: src/Main.java:42             │ │
  │ │ NPE 가능성 — null 체크 누락        │ │
  │ │ 💡 Optional.ofNullable() 사용 권장 │ │
  │ │ [👍 3] [👎 0]                      │ │
  │ ├─────────────────────────────────────┤ │
  │ │ 🟡 WARNING | CONVENTION            │ │
  │ │ file: src/Utils.java:15            │ │
  │ │ 메서드명이 컨벤션에 맞지 않음       │ │
  │ │ 💡 camelCase로 변경 권장            │ │
  │ │ [👍 1] [👎 0]                      │ │
  │ └─────────────────────────────────────┘ │
  └─────────────────────────────────────────┘

Props: 없음 (useParams로 id 추출)
State:
  review: ReviewDetail | null
  severityFilter: string | null
  categoryFilter: string | null
  loading: boolean

API 호출:
  GET /api/autoreview/reviews/{id}
  POST /api/autoreview/reviews/{reviewId}/issues/{issueId}/feedback
```

### 2.3 AutoReviewSearchPage (`/autoreview/search`)

```
구조:
  ┌─────────────────────────────────────────┐
  │ h1: 리뷰 검색                           │
  ├─────────────────────────────────────────┤
  │ [검색어 입력] [프로젝트 필터] [심각도]  │
  │ [카테고리] [기간]  [검색 버튼]          │
  ├─────────────────────────────────────────┤
  │ 검색 결과 (이슈 단위)                   │
  │ ┌─────────────────────────────────────┐ │
  │ │ MR: feat: 로그인 개선               │ │
  │ │ 🔴 SECURITY | src/Auth.java:28     │ │
  │ │ SQL Injection 취약점 발견           │ │
  │ └─────────────────────────────────────┘ │
  │ [Pagination]                            │
  └─────────────────────────────────────────┘

Props: 없음
State:
  keyword: string
  projectId: number | null
  severity: string | null
  category: string | null
  results: ReviewSummary[]
  page: number
  loading: boolean

API 호출:
  GET /api/autoreview/reviews/search?keyword={}&projectId={}&severity={}&category={}
```

### 2.4 AutoReviewSettingsPage (`/autoreview/settings`, ADMIN only)

```
구조:
  ┌─────────────────────────────────────────┐
  │ h1: AutoReview 설정                     │
  ├─────────────────────────────────────────┤
  │ 봇 토큰 설정                            │
  │ ┌─────────────────────────────────────┐ │
  │ │ GitLab Bot Token: [••••••••] [갱신] │ │
  │ │ 상태: ✅ 등록됨                     │ │
  │ └─────────────────────────────────────┘ │
  ├─────────────────────────────────────────┤
  │ 프로젝트 목록                [+ 등록]   │
  │ ┌─────────────────────────────────────┐ │
  │ │ 프로젝트명 | URL | 상태 | 액션      │ │
  │ │ ─────────────────────────────────── │ │
  │ │ my-app | gitlab.com/... | 🟢 | [⚙] │ │
  │ │ api-svc | gitlab.com/..| 🔴 | [⚙]  │ │
  │ └─────────────────────────────────────┘ │
  ├─────────────────────────────────────────┤
  │ 프로젝트 설정 (선택 시 확장)            │
  │ ┌─────────────────────────────────────┐ │
  │ │ 활성화: [토글]                      │ │
  │ │ 브랜치 패턴: [main,develop,rel*]    │ │
  │ │ 아리톡 Webhook URL: [입력]          │ │
  │ │ 컨벤션 가이드: [Markdown 에디터]    │ │
  │ │ [저장] [삭제]                       │ │
  │ └─────────────────────────────────────┘ │
  └─────────────────────────────────────────┘

Props: 없음
State:
  botTokenStatus: 'registered' | 'none'
  projects: AutoReviewProject[]
  selectedProjectId: number | null
  formData: ProjectSettingsForm
  loading: boolean

API 호출:
  GET /api/autoreview/projects
  POST /api/autoreview/projects
  PUT /api/autoreview/projects/{id}
  DELETE /api/autoreview/projects/{id}
  PUT /api/autoreview/settings/token
```

---

## 3. Feature Components

### 3.1 ReviewList
```
Props:
  reviews: ReviewSummary[]
  loading: boolean
  onRowClick: (id: number) => void

렌더링: Table (shadcn/ui) — MR 제목, 상태 배지, 심각도 카운트, 날짜
```

### 3.2 ReviewDetail
```
Props:
  review: ReviewDetailResponse
  onFeedback: (issueId: number, feedback: 'up' | 'down') => void

렌더링: 요약 Note (Markdown) + IssueCard 목록
```

### 3.3 IssueCard
```
Props:
  issue: ReviewIssueResponse
  onFeedback: (feedback: 'up' | 'down') => void

렌더링:
  심각도 배지 + 카테고리 배지
  파일:라인 (monospace)
  설명 텍스트
  💡 제안 텍스트
  FeedbackButton
```

### 3.4 FeedbackButton
```
Props:
  currentFeedback: 'up' | 'down' | null
  onFeedback: (feedback: 'up' | 'down') => void

렌더링: 👍 / 👎 토글 버튼 (활성 상태 하이라이트)
```

### 3.5 ReviewStats
```
Props:
  stats: ReviewStatsResponse

렌더링:
  일별 리뷰 건수 Line Chart
  심각도 분포 Pie Chart
  카테고리 분포 Bar Chart
  (차트 라이브러리: recharts — 기존 프로젝트에 없으면 추가)
```

### 3.6 ProjectSettingsForm
```
Props:
  project?: AutoReviewProject (편집 시)
  onSubmit: (data: ProjectFormData) => void
  onDelete?: () => void

State:
  enabled: boolean
  branchPattern: string
  ariTalkWebhookUrl: string
  conventionGuide: string

Validation:
  branchPattern: 필수 (기본값 '*')
  ariTalkWebhookUrl: URL 형식 (선택)
  conventionGuide: 선택
```

### 3.7 SeverityBadge
```
Props: severity: 'CRITICAL' | 'WARNING' | 'INFO'
렌더링: 🔴/🟡/🔵 + 텍스트 (shadcn Badge variant)
```

### 3.8 CategoryBadge
```
Props: category: 'CONVENTION' | 'BUG' | 'SECURITY' | 'PERFORMANCE'
렌더링: 카테고리명 Badge (outline variant)
```

---

## 4. API Client

### 4.1 `lib/api/autoreview.ts`

```typescript
// 리뷰 이력
getReviews(projectId: number, page: number, size: number): Promise<PageResponse<ReviewSummary>>
getReviewDetail(id: number): Promise<ReviewDetail>
searchReviews(params: SearchParams): Promise<PageResponse<ReviewSummary>>
getStats(projectId: number, startDate: string, endDate: string): Promise<ReviewStats>
submitFeedback(reviewId: number, issueId: number, feedback: 'up' | 'down'): Promise<void>

// 설정 (ADMIN)
getProjects(): Promise<AutoReviewProject[]>
registerProject(data: ProjectRequest): Promise<AutoReviewProject>
updateProject(id: number, data: ProjectUpdateRequest): Promise<AutoReviewProject>
deleteProject(id: number): Promise<void>
updateBotToken(token: string): Promise<void>
```

---

## 5. Types

### 5.1 `types/autoreview.ts`

```typescript
interface ReviewSummary {
  id: number;
  mrTitle: string;
  mrUrl: string;
  mrAuthor: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  issueCount: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  createdAt: string;
  completedAt: string | null;
}

interface ReviewDetail extends ReviewSummary {
  sourceBranch: string;
  targetBranch: string;
  summaryNote: string;
  issues: ReviewIssue[];
}

interface ReviewIssue {
  id: number;
  filePath: string;
  lineNumber: number | null;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  category: 'CONVENTION' | 'BUG' | 'SECURITY' | 'PERFORMANCE';
  description: string;
  suggestion: string;
  feedback: 'up' | 'down' | null;
}

interface ReviewStats {
  totalReviews: number;
  totalIssues: number;
  bySeverity: Record<string, number>;
  byCategory: Record<string, number>;
  dailyCounts: { date: string; count: number }[];
}

interface AutoReviewProject {
  id: number;
  gitlabProjectId: number;
  gitlabProjectUrl: string;
  projectName: string;
  enabled: boolean;
  branchPattern: string;
  hasConventionGuide: boolean;
  ariTalkWebhookUrl: string | null;
  createdAt: string;
}
```

---

## 6. SSE 알림 통합

```
기존 useSSE hook 활용:
  이벤트 타입: "autoreview"
  데이터: { reviewId, mrTitle, issueCount, severityCounts }
  동작: Toast 알림 표시 → 클릭 시 /autoreview/reviews/{reviewId}로 이동
```
