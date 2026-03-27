# Skill Creator — 스킬 자동 생성 및 평가 도구

> Anthropic 공식 스킬. 스킬을 만들고, 테스트하고, 최적화하는 메타 스킬.
> 출처: https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md

---

## 개요

**Skill Creator**는 Anthropic의 공식 `anthropics/skills` 저장소에 포함된 메타 스킬입니다.
"~~하는 스킬 만들어줘"라고 요청하면:

1. 스킬을 자동으로 생성하고
2. 스킬 적용 전/후를 비교 테스트하고
3. 정량적 벤치마크 결과까지 제공합니다

---

## 설치 방법

```bash
# anthropics/skills 저장소에서 skill-creator 복사
git clone https://github.com/anthropics/skills.git
cp -r skills/skills/skill-creator ~/.claude/skills/
```

설치 후 Claude Code에서 자동으로 인식됩니다.

---

## 워크플로우

### Phase 1: 스킬 생성

```
사용자: "프론트엔드 UX를 평가하는 스킬을 만들어줘"
    ↓
Skill Creator:
    1. 의도 파악 — 무엇을, 언제, 어떤 형식으로?
    2. 인터뷰 — 엣지 케이스, 입출력 형식, 의존성 질문
    3. SKILL.md 작성 — YAML frontmatter + Markdown 지시사항
```

### Phase 2: 테스트 및 평가 (Before/After 비교)

```
Skill Creator:
    4. 테스트 케이스 2~3개 생성 (실제 사용자 쿼리 기반)
    5. 병렬 실행:
       ├── [WITH skill]    스킬 적용 버전
       └── [WITHOUT skill] 기본 버전 (baseline)
    6. 정량적 assertion으로 채점
    7. 벤치마크 결과 생성
```

### Phase 3: 반복 개선

```
    8. 브라우저 기반 리뷰어에서 결과 확인
    9. 사용자 피드백 수집 → feedback.json
   10. 스킬 개선 → 다음 iteration으로 재테스트
```

---

## 평가 시스템 상세

### 벤치마크 출력 예시

```json
{
  "pass_rate": 0.85,
  "mean_time": 23.3,
  "time_stddev": 2.1,
  "mean_tokens": 84852,
  "token_stddev": 5000,
  "delta": {
    "time": "-15%",
    "tokens": "-8%"
  }
}
```

### 개선 효과 (실측 데이터)

| 테스트 방식 | 성공률 |
|------------|--------|
| 테스트 없음 | 45% |
| 수동 테스트 (5 cases) | 67% |
| 구조화된 평가 (10+ cases) | 89% |
| 평가 + A/B 테스트 | 94% |

> 한 개발자가 2번의 최적화 사이클로 스킬 성공률을 67% → 94%로 개선

### Blind Comparison (블라인드 비교)

독립 에이전트가 두 결과물을 어떤 것이 스킬 적용인지 모른 채 평가합니다.
(`agents/comparator.md` 참조)

---

## Description 최적화

스킬의 `description` 필드는 Claude가 언제 스킬을 자동 호출할지 결정하는 핵심입니다.

### 최적화 프로세스

```
1. Trigger Eval Set 생성:
   - should-trigger 쿼리 10개 (이 스킬이 호출되어야 하는 상황)
   - should-not-trigger 쿼리 10개 (호출되면 안 되는 상황)

2. 반복 루프 (최대 5회):
   python -m scripts.run_loop \
     --eval-set trigger-eval.json \
     --skill-path my-skill \
     --model claude-opus-4-6 \
     --max-iterations 5

3. 실패 케이스 분석 → description 자동 개선
```

---

## 스킬 파일 구조

```
skill-name/
├── SKILL.md              # 필수 — 스킬 정의
├── scripts/              # 선택 — 결정적 작업용 실행 코드
├── references/           # 선택 — 필요 시 로드되는 문서
└── assets/               # 선택 — 템플릿, 아이콘 등
```

### SKILL.md 작성 원칙

| 원칙 | 설명 |
|------|------|
| **Progressive Disclosure** | 메타데이터는 항상 컨텍스트에, SKILL.md는 ~500줄 이내, 리소스는 필요 시 로드 |
| **명령형 문체** | "~하세요" 형태로 작성 |
| **Why 설명** | 지시 뒤에 이유를 함께 기술 |
| **구체적 예시** | 입력 → 출력 예시를 포함 |
| **Pushy Description** | 트리거 조건을 구체적으로 명시하여 자동 호출 확률 높임 |

---

## 실습 계획

이 프로젝트에서 Skill Creator를 활용한 실습 순서:

1. **Skill Creator 설치** — `~/.claude/skills/skill-creator/`
2. **L1 UX Heuristics 스킬 생성** — "UX를 Nielsen 10 Heuristics로 평가하는 스킬 만들어줘"
3. **Before/After 비교 실행** — 스킬 적용 전후 평가 품질 차이 확인
4. **반복 개선** — 피드백 기반으로 스킬 품질 향상
5. **나머지 Layer 스킬 생성** — L2~L6까지 동일 프로세스

---

## 참고 자료

- [Anthropic Skills Repository](https://github.com/anthropics/skills)
- [Skill Creator SKILL.md](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md)
- [Claude Code Skills 공식 문서](https://code.claude.com/docs/en/skills)
- [Skill Creator 가이드 (apidog)](https://apidog.com/blog/claude-code-skill-creator-guide/)
