# Q&A 기록

> 학습 중 생긴 질문과 답변을 기록합니다.

---

## 커리큘럼 설계 단계

### Q1. 이 커리큘럼이 2026년 AI Agent 트렌드에서 핵심인가?

**B+ 수준.** MCP, LangGraph, A2A 등 키워드는 정확하지만 구조적 한계 있음.

- 잘 잡은 것: MCP, LangGraph, Human-in-the-Loop, 성능 평가
- 빠진 것: Anthropic 6대 패턴, Workflow vs Agent 구분, 실패 처리, 비용 관리
- 결론: Anthropic 설계 철학을 통합하여 보강한 커리큘럼으로 재설계함

### Q2. Claude Code가 다 해주는데 왜 배우나?

**"만들어줘"로 되는 것과 안 되는 것이 다름.**

```
되는 것:   Agent 코드 생성
안 되는 것: 왜 실패하는지 판단, 비용 폭발 시 구조 변경,
          폐쇄망에서 약한 모델로 직접 구축, 컴플라이언스 설계
```

이 과정의 진짜 목표:
> ~~Agent를 코딩할 수 있다~~
> **Agent를 설계하고, AI에게 올바른 지시를 내리고, 결과를 판단할 수 있다.**

### Q3. 폐쇄망에서 GLM-4.7로 Agent를 만드는데 이 지식이 필수인가?

**더 필수.** 모델이 약할수록 설계 역량이 더 중요.

```
Claude (강한 모델): 설계가 나빠도 모델 성능이 커버
GLM-4.7 (약한 모델): 설계가 나쁘면 바로 실패. Tool description 한 글자 차이로 결과 달라짐
```

Claude Code CLI + 마크다운 하네스는 "개발자 도구"이지 "최종 사용자 제품"이 아님.
폐쇄망에서는 Claude Code도 사용 불가 (인터넷 필요).

### Q4. Claude Code의 마크다운 하네스(스킬/커맨드/에이전트)로 대체 가능한가?

**가능한 것과 불가능한 것이 있음.**

| 가능 | 불가능 |
|------|--------|
| 코드 생성/리뷰 자동화 | 폐쇄망에서 실행 |
| Git 워크플로우 | 고객에게 서비스하는 Agent 제품 |
| 문서 생성 | GLM-4.7 기반 Agent 시스템 |
| MCP 연결 | 실시간 API 서비스 |

결론: Claude Code는 "배우는 도구 + 프로토타이핑 도구", 이 과정의 지식은 "폐쇄망에서 직접 만드는 역량". 대체가 아니라 보완 관계.

### Q5. Opus로 계획, Sonnet으로 코드 작성 — 적절한가?

**매우 적절.** 실제 개발팀과 같은 구조.

- Opus: 깊은 추론, 아키텍처 판단, 트레이드오프 분석
- Sonnet: 빠르고 비용 효율적, 코드 생성 품질 충분

### Q6. Windows와 macOS 양쪽에서 번갈아 실습 가능한가?

**가능.** 주의할 것 2가지:

1. `.env` 파일 — 각 머신에 따로 생성 (gitignore 대상)
2. `venv` — 각 머신에서 따로 생성 (gitignore 대상)

코드는 GitHub에서 pull/push로 동기화. `requirements.txt`로 패키지 통일.

---

## Step 0: 환경 세팅

### Q7. 이 커리큘럼 수행하려면 돈 내고 쓰는 API가 있어야 하나?

**거의 무료로 가능.**

| 방법 | 비용 |
|------|------|
| Google Gemini API (AI Studio) | 무료 |
| Groq API | 무료 |
| Ollama 로컬 | 무료 |
| OpenAI API | $5~ 충전 필요 |
| Anthropic API | $5~ 충전 필요 |

우리는 Gemini API (무료)로 진행.

### Q8. Anthropic API 키 발급 방법은?

https://console.anthropic.com/settings/keys → "Create Key" → `sk-ant-api03-...` 형태의 키 복사.
단, **API 크레딧은 Claude.ai 구독과 별도**. 잔액 없으면 충전 필요.

### Q9. $120 크레딧이 있는데 API로 쓸 수 있나?

**아니오.** 그건 Claude.ai 웹 채팅 또는 Claude Code CLI 구독 크레딧.
API 크레딧은 https://console.anthropic.com/settings/billing 에서 별도 확인/충전.

```
Claude.ai 구독     → 웹 채팅용. API와 별개
Claude Code 구독   → CLI 사용료. API와 별개
Anthropic API      → console.anthropic.com에서 별도 충전
```

### Q10. GPT Pro 구독 중인데 구독제로 API 이용 가능한가?

**아니오.** ChatGPT Pro($200/월)는 웹/앱 전용. API는 platform.openai.com에서 별도 충전.
Claude와 동일한 구조 — 구독과 API는 별개.

### Q11. Gemini API 무료 한도는? 과금되면 어떻게 되나?

AI Studio에서 발급한 키는 한도 초과 시 **에러 발생** (과금 아님). 돈 나갈 일 없음.

| 모델 | 분당 요청 | 일일 요청 |
|------|----------|----------|
| Gemini 2.5 Flash | 10회 | 500회 |
| Gemini 2.5 Pro | 5회 | 25회 |

### Q12. Gemini API 사용량/한도 확인 방법은?

- **방법 1**: https://aistudio.google.com/apikey → 키 클릭 → 사용 통계
- **방법 2**: https://console.cloud.google.com/apis/dashboard → "Generative Language API"
- **방법 3**: 코드 실행 시 토큰 사용량이 출력됨

과금 여부 확인: AI Studio에서 만든 키 → 키 옆에 "Free of charge" 표시 → 무료 확정.

### Q13. `/btw` 명령으로 Claude가 자율적으로 세팅한 내용을 모르겠다

`day1/step0_setup/SETUP_LOG.md`에 "무엇을 했고, 왜 했는가"를 초보자용으로 상세 정리함.
Python 버전 확인, venv 생성, 패키지 설치, 파일 생성 등 모든 과정을 비유와 함께 설명.

### Q14. 마크다운 문서들은 어디서 관리하나?

`docs/` 디렉토리 하위에서 관리.

```
docs/
├── AGENT_GUIDE.md       — 교육 에이전트 지침서
├── CURRICULUM_REVIEW.md — 커리큘럼 전문가 리뷰
├── curriculum.md        — 커리큘럼 본문
└── qna_history.md       — 이 파일
```

---

## Step 1-1: Raw LLM API 이해

### Q15. `ModuleNotFoundError: No module named 'dotenv'` 에러 원인?

**가상환경(venv)을 활성화하지 않고 실행했기 때문.**

```
시스템 Python (패키지 없음)  ← 이걸로 실행하면 에러
venv Python (패키지 설치됨)  ← 이걸로 실행해야 정상
```

해결: 실행 전에 항상 `source venv/Scripts/activate` (Windows) 또는 `source venv/bin/activate` (macOS).
프롬프트에 `(venv)`가 붙으면 활성화된 상태.

### Q16. Python 프로그램 실행 방법은?

```bash
# 1. 가상환경 활성화 (터미널 열 때마다 한 번)
source venv/Scripts/activate     # Windows
source venv/bin/activate         # macOS

# 2. 프로젝트 루트에서 실행
python day1/step1_1_raw_api/01_first_call.py
```

### Q17. 터미널에서 한글이 깨지는 이유?

Windows 터미널의 기본 인코딩이 CP949인데 Python은 UTF-8로 출력하기 때문.
`common.py`에서 `sys.stdout`을 UTF-8로 감싸서 해결함.
모든 실습 파일이 `from common import client`로 시작하면 자동 적용.

### Q18. LLM에게 "서울 날씨 알려줘"라고 하면 실제로 검색하나?

**아니오.** LLM은 인터넷 검색을 하지 않음.
학습 데이터에서 "이런 질문 뒤에 올 법한 텍스트"를 생성할 뿐.
이것이 나중에 Tool Calling과 Agent가 필요한 이유 — LLM 혼자서는 외부 세계와 상호작용 불가.

### Q19. 대화에서 설명한 교육 내용은 어디에 저장되나?

각 Step 디렉토리에 파일로 저장:

```
day1/step1_1_raw_api/
├── NOTE.md           ← 원리 설명 (Phase 1)
├── 01_first_call.py  ← 최소 실험 코드 (Phase 2)
├── 02_xxx.py         ← 구현 코드 (Phase 3)
└── ...
```

대화 내용은 휘발되므로, 핵심 내용은 반드시 파일로 남김.

### Q20. Gemini 2.5 Flash 과금되는 거 맞아? 55원이 청구됐는데?

**billing account가 연결되어 있으면 무료 한도 초과 시 과금 가능.**

- AI Studio 키 + billing 미연결 → 한도 초과 시 에러 (과금 불가)
- AI Studio 키 + billing 연결 → 한도 초과 시 과금됨

하지만 55원($0.04) 수준이면 이 과정 전체를 해도 $1 미만.
Google Cloud 무료 크레딧($20~30)이 있으면 그것에서 차감됨.

무료 한도 (billing 연결과 무관):
- Gemini 2.5 Flash: 10 req/min, 250 req/day
- Gemini 2.5 Pro: 5 req/min, 100 req/day
- Gemini 2.5 Flash-Lite: 15 req/min, 1,000 req/day

### Q21. Google Cloud 크레딧 잔액 확인 방법?

https://console.cloud.google.com/billing → 결제 계정 클릭 → "크레딧(Credits)" 탭.
또는 직접: https://console.cloud.google.com/billing/credits

### Q22. Tool 정의는 설명서인데, 실제 함수는 어디에?

Tool/FunctionDeclaration은 LLM에게 보여주는 "설명서(스키마)"일 뿐.
실제 함수는 우리가 별도로 만들어야 함.

```
설명서: FunctionDeclaration(name="get_stock_price", description="...")
실행:   우리 코드의 if/elif 블록 또는 실제 API 호출 함수
```

LLM은 description만 보고 "이 도구를 이 인자로 호출해줘"라고 JSON 응답을 보냄.

### Q23. Tool을 실행하는 건 Claude Code인가, Python 프로그램인가?

**상황에 따라 다름.** "누가 실행하는가"는 Agent를 만든 사람이 결정.

- 우리 실습: 우리 Python 코드가 실행 (if/elif 블록)
- Claude Code CLI: Claude Code에 내장된 도구가 실행 (Read, Edit, Bash 등)
- 사내 서비스: 우리가 만든 서버(FastAPI 등)가 실행

### Q24. Claude Code CLI에 내장된 도구가 많은가?

네. Claude Code CLI 자체가 Agent이며, 지금 이 대화에서 쓰이는 것들이 전부 도구:

```
Read, Write, Edit    → 파일 조작
Bash                 → 터미널 명령 실행
Glob, Grep           → 파일/코드 검색
WebFetch, WebSearch  → 웹 접근
Agent                → 서브 에이전트 실행
```

Claude Code의 구조 = LLM(Claude) + 도구들 + while 루프 → 우리가 만드는 Agent와 동일한 구조.

---

## Step 1-4: Context Engineering

### Q25. Few-shot과 Zero-shot의 차이는?

"shot" = 예시의 개수.

```
Zero-shot: 예시 0개. 지시만 줌. "JSON으로 출력해"
One-shot:  예시 1개. "이렇게 해줘" + 샘플 1개
Few-shot:  예시 2~5개. 여러 샘플 제공
```

비유: Zero-shot = "이력서 써와", Few-shot = "이력서 써와, 여기 샘플 줄게"

실무에서는 Few-shot이 거의 항상 더 좋음.
특히 JSON 등 구조화된 출력, 약한 모델(GLM-4.7)에서 효과적.
