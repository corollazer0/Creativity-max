# Step 0: 환경 세팅 — 무엇을 했고, 왜 했는가

> 이 문서는 Claude가 자동으로 수행한 환경 세팅 과정을 설명합니다.
> 초보자가 "내 컴퓨터에 무슨 일이 일어난 건지" 이해할 수 있도록 작성했습니다.

---

## 1. Python 버전 확인

**실행한 명령어:**
```bash
python --version
```

**결과:** `Python 3.12.1`

**이게 뭐냐면:**
- Python은 프로그래밍 언어입니다. AI Agent 개발에 가장 많이 쓰이는 언어입니다.
- 이미 당신의 컴퓨터에 3.12.1 버전이 설치되어 있었습니다.
- 우리 과정에 필요한 최소 버전은 3.11이니까 충분합니다.
- **당신이 할 일: 없음** (이미 설치되어 있음)

---

## 2. 가상환경(venv) 생성

**실행한 명령어:**
```bash
python -m venv venv
```

**이게 뭐냐면:**
- "가상환경"은 프로젝트 전용 격리된 공간입니다.
- 비유: 집 전체(컴퓨터)에 가구를 아무 데나 놓지 않고, 방 하나(venv)를 만들어서 그 안에만 정리하는 것.
- 이 프로젝트에서 설치하는 패키지(라이브러리)가 다른 프로젝트에 영향을 주지 않게 해줍니다.

**결과:**
- 프로젝트 폴더 안에 `venv/` 폴더가 생겼습니다.
- 이 폴더 안에 이 프로젝트 전용 Python과 패키지들이 들어갑니다.
- `.gitignore`에 등록해서 GitHub에는 올라가지 않습니다 (다른 컴퓨터에서는 다시 만들면 됨).

**macOS에서 작업할 때는:**
```bash
python3 -m venv venv    # 가상환경 생성 (한 번만)
source venv/bin/activate # 가상환경 활성화 (매번)
```

**Windows에서 작업할 때는:**
```bash
python -m venv venv              # 가상환경 생성 (한 번만)
source venv/Scripts/activate     # Git Bash에서 활성화 (매번)
# 또는
.\venv\Scripts\activate          # PowerShell에서 활성화 (매번)
```

---

## 3. 패키지 설치

**실행한 명령어:**
```bash
source venv/Scripts/activate     # 가상환경 활성화
pip install anthropic python-dotenv
```

**이게 뭐냐면:**
- `pip install`은 Python 패키지(남이 만든 도구)를 설치하는 명령어입니다.
- 비유: 앱스토어에서 앱을 다운받는 것과 같습니다.

**설치한 패키지 2개:**

| 패키지 | 무엇을 하는 건가 | 왜 필요한가 |
|--------|-----------------|------------|
| `anthropic` | Claude AI에게 메시지를 보내고 답변을 받는 도구 | AI Agent의 "두뇌" 역할인 Claude API를 호출하기 위해 |
| `python-dotenv` | `.env` 파일에서 비밀 설정값을 읽어오는 도구 | API 키(비밀번호 같은 것)를 코드에 직접 쓰지 않기 위해 |

**함께 자동 설치된 것들 (의존성):**
- `httpx`, `httpcore` — 인터넷으로 API 요청을 보내는 도구
- `pydantic` — 데이터를 검증하는 도구
- `anyio`, `sniffio` — 비동기 처리 도구
- `jiter` — JSON 파싱 도구
- 기타 (`h11`, `idna`, `certifi` 등) — 네트워크 통신에 필요한 기본 도구들

→ 이것들은 `anthropic`이 작동하려면 필요한 도구들이라 자동으로 딸려 설치된 것입니다.
당신이 직접 사용할 일은 거의 없습니다.

---

## 4. 파일 생성

### 4-1. `.gitignore` 파일

**위치:** 프로젝트 루트

**내용:**
```
.env           # API 키 파일 — GitHub에 올리면 위험!
venv/          # 가상환경 — 각 컴퓨터에서 따로 만듦
__pycache__/   # Python이 자동 생성하는 캐시
*.pyc          # 컴파일된 Python 파일
.DS_Store      # macOS가 자동 생성하는 파일
```

**이게 뭐냐면:**
- Git(버전관리)에게 "이 파일들은 무시해, GitHub에 올리지 마" 라고 알려주는 파일입니다.
- 특히 `.env` 파일에 API 키(비밀번호)가 들어가는데, 이걸 GitHub에 올리면 남들이 볼 수 있어서 위험합니다.

### 4-2. `requirements.txt` 파일

**위치:** 프로젝트 루트

**내용 요약:**
```
# Day 1에서 쓸 패키지 (지금 설치함)
anthropic>=0.42.0
python-dotenv>=1.0.0

# Day 2에서 쓸 패키지 (아직 주석 처리 = 설치 안 함)
# langchain, langgraph, chromadb 등

# Day 3에서 쓸 패키지 (아직 주석 처리)
# langsmith, fastapi 등
```

**이게 뭐냐면:**
- "이 프로젝트에 필요한 패키지 목록"입니다.
- macOS에서 작업할 때 이 파일로 한 번에 설치할 수 있습니다:
  ```bash
  pip install -r requirements.txt
  ```
- Day 1에서는 프레임워크(LangChain 등) 없이 Raw API만 씁니다. 의도적입니다.

---

## 5. 현재 프로젝트 폴더 구조

```
ai-agent-lang-chain/
├── .claude/CLAUDE.md        ✅ Claude가 프로젝트 목적을 인지하는 파일
├── .gitignore               ✅ GitHub에 안 올릴 파일 목록
├── requirements.txt         ✅ 필요한 패키지 목록
├── docs/                    ✅ 마크다운 문서
│   ├── AGENT_GUIDE.md       ✅ 교육 진행 규칙서
│   ├── CURRICULUM_REVIEW.md ✅ 커리큘럼 전문가 리뷰
│   └── curriculum.md        ✅ 커리큘럼 본문
├── reference/               ✅ 원본 강좌 자료
├── day1/
│   └── step0_setup/
│       └── SETUP_LOG.md     ✅ 이 파일
├── .env                     ✅ API 키 (GitHub에 안 올라감)
└── venv/                    ✅ 가상환경 (GitHub에 안 올라감)
```

---

## 6. API 설정 (완료)

### 사용 API: Google Gemini (무료)

처음에 Anthropic API를 시도했으나 API 크레딧이 별도 충전 필요.
**Google Gemini API (AI Studio 발급)** 로 변경하여 무료로 진행.

**참고: Claude.ai 구독, ChatGPT Pro 구독은 모두 API와 별개입니다.**

```
Claude.ai 구독 ($20/월)     → 웹 채팅 전용. API 사용 불가
ChatGPT Pro 구독 ($200/월)  → 웹 채팅 전용. API 사용 불가
API 크레딧                   → 별도 충전 또는 무료 티어 사용
```

### `.env` 파일 내용

```
GOOGLE_API_KEY=AI...발급받은키
```

### 무료 한도

| 모델 | 분당 요청 | 일일 요청 | 분당 토큰 |
|------|----------|----------|----------|
| Gemini 2.5 Flash | 10회 | 500회 | 250,000 |
| Gemini 2.5 Pro | 5회 | 25회 | 100,000 |

- AI Studio에서 만든 키는 **한도 초과 시 에러** (과금 아님). 돈 나갈 일 없음.
- 이 과정 전체 실습에 충분한 한도.

### 사용량 확인 방법

- **방법 1**: https://aistudio.google.com/apikey → 키 클릭 → 사용 통계
- **방법 2**: https://console.cloud.google.com/apis/dashboard → "Generative Language API"
- **방법 3**: 코드 실행 시 토큰 사용량이 출력됨 (매 실습에서 확인)

### API 호출 테스트 결과 (성공)

```
Model: gemini-2.5-flash
Response: 안녕하세요.
Input tokens: 10
Output tokens: 2
Billing: FREE
```

---

## 7. macOS에서 이어할 때 체크리스트

macOS에서 이 프로젝트를 처음 열 때:

```bash
# 1. GitHub에서 코드 받기
git pull

# 2. 가상환경 만들기 (한 번만)
python3 -m venv venv

# 3. 가상환경 활성화 (매번)
source venv/bin/activate

# 4. 패키지 설치 (한 번만)
pip install -r requirements.txt

# 5. .env 파일 만들기 (한 번만 — Windows와 동일한 API 키 사용)
echo "GOOGLE_API_KEY=여기에키입력" > .env
```

이후부터는 매번 3번(활성화)만 하면 됩니다.
