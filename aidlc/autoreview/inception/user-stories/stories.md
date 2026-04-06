# AutoReview — User Stories

---

## Epic-AR-01: AutoReview 설정 관리

### US-AR-01-01: GitLab 프로젝트 등록
- **Priority**: Must
- **Persona**: 김관리 (ADMIN)
- **As a** 시스템 관리자
- **I want** GitLab 프로젝트를 AutoReview에 등록할 수 있기를
- **So that** 해당 프로젝트의 MR에 대해 AI 자동 리뷰가 활성화된다

**Acceptance Criteria:**
1. Given 관리자로 로그인했을 때, When AutoReview 설정 페이지에 접속하면, Then 등록된 프로젝트 목록이 표시된다
2. Given 새 프로젝트 등록 시, When GitLab 프로젝트 URL과 Webhook Secret을 입력하고 저장하면, Then 프로젝트가 등록되고 Webhook 수신 준비 상태가 된다
3. Given 등록된 프로젝트를 삭제할 때, When 삭제 버튼을 클릭하고 확인하면, Then 해당 프로젝트가 AutoReview에서 제거된다
4. Given 일반 사용자(USER)로 로그인했을 때, When AutoReview 설정 페이지에 접근하면, Then 접근이 거부된다

---

### US-AR-01-02: GitLab 봇 토큰 관리
- **Priority**: Must
- **Persona**: 김관리 (ADMIN)
- **As a** 시스템 관리자
- **I want** ai-review-bot의 Personal Access Token을 등록/갱신할 수 있기를
- **So that** AutoReview가 GitLab API를 통해 코드 조회 및 코멘트 작성을 할 수 있다

**Acceptance Criteria:**
1. Given AutoReview 설정 페이지에서, When 봇 토큰을 입력하고 저장하면, Then 토큰이 암호화되어 DB에 저장된다
2. Given 기존 토큰이 등록되어 있을 때, When 새 토큰으로 갱신하면, Then 기존 토큰이 새 토큰으로 교체된다
3. Given 토큰 등록 시, When 유효하지 않은 토큰을 입력하면, Then 검증 실패 메시지가 표시된다

---

### US-AR-01-03: 프로젝트별 설정 관리
- **Priority**: Must
- **Persona**: 김관리 (ADMIN)
- **As a** 시스템 관리자
- **I want** 프로젝트별로 AutoReview ON/OFF, 대상 브랜치 패턴, 코딩 컨벤션 가이드를 설정할 수 있기를
- **So that** 프로젝트 특성에 맞게 AutoReview를 세밀하게 제어할 수 있다

**Acceptance Criteria:**
1. Given 등록된 프로젝트의 설정 화면에서, When 활성화 토글을 OFF로 변경하면, Then 해당 프로젝트의 Webhook이 무시된다
2. Given 브랜치 필터 설정에서, When `main,develop,release/*` 패턴을 입력하면, Then 해당 패턴에 매칭되는 target branch의 MR만 리뷰 대상이 된다
3. Given 컨벤션 가이드 입력란에서, When Markdown 텍스트를 입력하고 저장하면, Then AI 리뷰 시 해당 컨벤션이 프롬프트에 주입된다
4. Given 컨벤션 가이드가 미등록된 프로젝트에서, When AI 리뷰가 실행되면, Then 일반 best practice 기준으로 리뷰가 수행된다

---

## Epic-AR-02: Webhook 수신 및 AI 리뷰 파이프라인

### US-AR-02-01: GitLab Webhook 수신
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** MR을 생성하고 `AI-REVIEW-REQ` 라벨을 추가하면 자동으로 AI 리뷰가 트리거되기를
- **So that** 별도 조작 없이 AI 코드 리뷰를 받을 수 있다

**Acceptance Criteria:**
1. Given GitLab에서 MR을 생성했을 때, When `AI-REVIEW-REQ` 라벨이 부착되어 있으면, Then AutoReview 파이프라인이 트리거된다
2. Given MR에 `AI-REVIEW-REQ` 라벨이 없을 때, When Webhook이 수신되면, Then 요청이 무시되고 200 OK가 반환된다
3. Given 등록되지 않은 프로젝트에서 Webhook이 수신될 때, When project_id가 매칭되지 않으면, Then 요청이 무시된다
4. Given Webhook Secret이 일치하지 않을 때, When 요청이 수신되면, Then 401 Unauthorized가 반환된다

---

### US-AR-02-02: 코드 수집 및 AI 분석
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** AI가 MR의 변경 코드를 자동으로 수집하고 분석하기를
- **So that** 코딩 컨벤션 위반, 잠재적 버그, 보안 취약점, 성능 이슈를 사전에 발견할 수 있다

**Acceptance Criteria:**
1. Given 리뷰가 트리거되었을 때, When GitLab API로 MR Diff를 조회하면, Then 변경된 파일의 Diff와 원본 소스가 수집된다
2. Given 수집된 코드가 LLM에 전송되었을 때, When 분석이 완료되면, Then 이슈 목록이 JSON 포맷(파일, 라인, 심각도, 카테고리, 설명, 제안)으로 반환된다
3. Given 심각도 분류는, When 이슈가 분류될 때, Then Critical / Warning / Info 3단계로 분류된다
4. Given 분석 항목은, When 코드가 분석될 때, Then 컨벤션 위반, 잠재적 버그, 보안 취약점, 성능 이슈 4개 카테고리로 분석된다
5. Given 대용량 MR(변경 파일 수/Diff 크기 초과)일 때, When 제한을 초과하면, Then 요약 리뷰가 수행되거나 스킵 알림이 발송된다

---

### US-AR-02-03: GitLab MR 코멘트 자동 작성
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** AI 리뷰 결과가 GitLab MR에 자동으로 코멘트로 작성되기를
- **So that** GitLab에서 바로 리뷰 결과를 확인할 수 있다

**Acceptance Criteria:**
1. Given AI 분석이 완료되었을 때, When 결과가 GitLab에 작성되면, Then MR에 전체 요약 Note 1개가 Markdown 형식으로 등록된다
2. Given 주요 이슈(Critical/Warning)가 있을 때, When 코멘트가 작성되면, Then 해당 파일/라인에 Inline Discussion이 생성된다
3. Given 모든 코멘트에는, When 작성될 때, Then `🤖 AutoReview` 접두사가 포함되어 AI 리뷰임이 명시된다
4. Given 요약 Note에는, When 작성될 때, Then 심각도별 이슈 개수와 카테고리별 분류가 포함된다

---

### US-AR-02-04: 비동기 처리 및 재시도
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** 리뷰 처리가 안정적으로 수행되기를
- **So that** 일시적 오류로 리뷰가 누락되지 않는다

**Acceptance Criteria:**
1. Given Webhook이 수신되었을 때, When 즉시 202 Accepted가 반환되면, Then 리뷰는 백그라운드에서 비동기 처리된다
2. Given LLM 호출이 실패했을 때, When 재시도가 수행되면, Then 최대 3회까지 exponential backoff로 재시도된다
3. Given 리뷰 요청의 상태는, When 처리 중일 때, Then PENDING → PROCESSING → COMPLETED / FAILED로 추적된다
4. Given 최종 실패(3회 재시도 후)했을 때, When 상태가 FAILED가 되면, Then 관리자에게 실패 알림이 발송된다

---

## Epic-AR-03: 리뷰 데이터 대시보드

### US-AR-03-01: 리뷰 이력 목록
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** 내가 속한 프로젝트의 AI 리뷰 이력을 목록으로 조회할 수 있기를
- **So that** 과거 리뷰 결과를 쉽게 찾아볼 수 있다

**Acceptance Criteria:**
1. Given AutoReview 대시보드에 접속했을 때, When 리뷰 이력 탭을 선택하면, Then 내가 속한 프로젝트의 MR별 리뷰 목록이 날짜순으로 표시된다
2. Given 리뷰 목록에서, When 각 항목을 확인하면, Then MR 제목, 리뷰 날짜, 이슈 수, 심각도 분포, 처리 상태가 표시된다
3. Given 프로젝트 멤버가 아닌 사용자가, When 해당 프로젝트의 리뷰에 접근하면, Then 접근이 거부된다

---

### US-AR-03-02: 리뷰 상세 조회
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** 특정 MR의 AI 리뷰 결과를 상세하게 조회할 수 있기를
- **So that** 각 이슈의 내용과 코드 위치를 정확히 파악할 수 있다

**Acceptance Criteria:**
1. Given 리뷰 이력에서 특정 항목을 클릭했을 때, When 상세 페이지가 열리면, Then AI 리뷰 전체 내용과 이슈 목록이 표시된다
2. Given 이슈 목록에서, When 각 이슈를 확인하면, Then 파일명, 라인 번호, 심각도, 카테고리, 설명, 제안이 표시된다
3. Given 상세 페이지에서, When GitLab MR 링크를 클릭하면, Then 해당 GitLab MR 페이지로 이동한다

---

### US-AR-03-03: 통계 대시보드
- **Priority**: Should
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** 프로젝트의 리뷰 통계를 시각적으로 확인할 수 있기를
- **So that** 팀의 코드 품질 추이와 주요 이슈 패턴을 파악할 수 있다

**Acceptance Criteria:**
1. Given 통계 대시보드에 접속했을 때, When 기간을 선택하면, Then 해당 기간의 리뷰 건수 추이가 차트로 표시된다
2. Given 통계 화면에서, When 이슈 유형 분포를 확인하면, Then 카테고리별(컨벤션/버그/보안/성능) 비율이 표시된다
3. Given 통계 화면에서, When 심각도 분포를 확인하면, Then Critical/Warning/Info별 비율이 표시된다

---

### US-AR-03-04: 리뷰 검색
- **Priority**: Should
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** 리뷰 내용, 파일명, 작성자 등으로 검색할 수 있기를
- **So that** 특정 이슈나 패턴을 빠르게 찾을 수 있다

**Acceptance Criteria:**
1. Given 대시보드 검색창에서, When 키워드를 입력하면, Then 리뷰 내용, 파일명, MR 제목에서 매칭되는 결과가 표시된다
2. Given 검색 결과에서, When 필터를 적용하면, Then 프로젝트, 심각도, 카테고리, 기간으로 결과를 좁힐 수 있다

---

### US-AR-03-05: 리뷰 피드백
- **Priority**: Should
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** AI 리뷰의 각 이슈에 👍/👎 피드백을 남길 수 있기를
- **So that** AI 리뷰의 유용성을 평가하고 향후 개선에 기여할 수 있다

**Acceptance Criteria:**
1. Given 리뷰 상세 페이지에서, When 각 이슈 옆의 👍 또는 👎 버튼을 클릭하면, Then 피드백이 저장된다
2. Given 이미 피드백을 남긴 이슈에서, When 다시 클릭하면, Then 피드백이 변경된다

---

## Epic-AR-04: 알림 시스템

### US-AR-04-01: 아리톡 알림
- **Priority**: Must
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** AI 리뷰가 완료되면 아리톡으로 요약 알림을 받기를
- **So that** 리뷰 결과를 즉시 인지하고 빠르게 대응할 수 있다

**Acceptance Criteria:**
1. Given AI 리뷰가 완료되었을 때, When 아리톡 알림이 발송되면, Then MR 제목, 이슈 개수, 심각도별 분류, 플랫폼 대시보드 링크가 포함된다
2. Given 리뷰 결과에 이슈가 없을 때, When 알림이 발송되면, Then "이슈 없음" 메시지와 함께 MR 링크가 포함된다
3. Given 리뷰 처리가 실패했을 때, When 알림이 발송되면, Then 실패 사유와 재시도 안내가 포함된다

---

### US-AR-04-02: 플랫폼 내 실시간 알림
- **Priority**: Should
- **Persona**: 이개발 (IT USER)
- **As a** 개발자
- **I want** 플랫폼 대시보드에서 리뷰 완료 알림을 실시간으로 받기를
- **So that** 대시보드를 보고 있을 때 즉시 리뷰 결과를 확인할 수 있다

**Acceptance Criteria:**
1. Given 플랫폼에 로그인한 상태에서, When AI 리뷰가 완료되면, Then SSE를 통해 Toast 알림이 표시된다
2. Given Toast 알림에서, When 클릭하면, Then 해당 리뷰 상세 페이지로 이동한다

---

## Story Summary

| Epic | Story ID | 제목 | Priority | Persona |
|---|---|---|---|---|
| AR-01 | US-AR-01-01 | GitLab 프로젝트 등록 | Must | 김관리 |
| AR-01 | US-AR-01-02 | GitLab 봇 토큰 관리 | Must | 김관리 |
| AR-01 | US-AR-01-03 | 프로젝트별 설정 관리 | Must | 김관리 |
| AR-02 | US-AR-02-01 | GitLab Webhook 수신 | Must | 이개발 |
| AR-02 | US-AR-02-02 | 코드 수집 및 AI 분석 | Must | 이개발 |
| AR-02 | US-AR-02-03 | GitLab MR 코멘트 자동 작성 | Must | 이개발 |
| AR-02 | US-AR-02-04 | 비동기 처리 및 재시도 | Must | 이개발 |
| AR-03 | US-AR-03-01 | 리뷰 이력 목록 | Must | 이개발 |
| AR-03 | US-AR-03-02 | 리뷰 상세 조회 | Must | 이개발 |
| AR-03 | US-AR-03-03 | 통계 대시보드 | Should | 이개발 |
| AR-03 | US-AR-03-04 | 리뷰 검색 | Should | 이개발 |
| AR-03 | US-AR-03-05 | 리뷰 피드백 | Should | 이개발 |
| AR-04 | US-AR-04-01 | 아리톡 알림 | Must | 이개발 |
| AR-04 | US-AR-04-02 | 플랫폼 내 실시간 알림 | Should | 이개발 |

**Must**: 10개 / **Should**: 4개 / **Total**: 14개
