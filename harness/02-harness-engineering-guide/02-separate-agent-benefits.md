# 별도 에이전트 vs 주 에이전트 — 기술적 이점 분석

> AI 시스템 관점에서 역할별 에이전트 분리의 과학적 근거
> 버전: 1.0.0

---

## 핵심 질문

> "주 에이전트에게 직접 품질 검토를 시키는 것과, 별도의 품질 에이전트를 정의해서 시키는 것의 차이는?"

결론부터: **단순한 정리가 아니라, 독립된 추론 경로를 확보하여 검토 신뢰도를 높이는 구조적 이점**이 있습니다.

---

## 1. Context Window 오염 (Context Pollution)

LLM은 컨텍스트 윈도우 내의 모든 토큰에 대해 attention을 계산합니다:

```
Attention(Q, K, V) = softmax(QK^T / √d_k)V
```

주 에이전트에 품질 검토를 직접 시키면:

- 개발 작업의 토큰(코드 작성, 디버깅 대화)과 품질 검토 토큰이 **같은 attention space를 공유**
- 컨텍스트가 길어질수록 **관련 정보에 대한 attention 가중치가 희석** (attention dilution)
- "Lost in the Middle" 현상 — 긴 컨텍스트의 중간에 위치한 정보는 recall 성능이 떨어짐

---

## 2. 비교표

| 측면 | 주 에이전트 직접 지시 | 별도 품질 에이전트 |
|------|----------------------|-------------------|
| **컨텍스트 순도** | 개발 + 리뷰 혼재, attention 분산 | 리뷰 전용 컨텍스트, 높은 집중도 |
| **역할 고정 (Role Anchoring)** | system prompt가 범용적 | system prompt에 "품질 검토자"로 강하게 고정 |
| **Confirmation Bias 감소** | 자기가 작성한 코드를 자기가 리뷰 — 동일 생성 분포에서 오류 탐지 어려움 | 독립된 inference로 다른 관점 생성 가능 |
| **컨텍스트 용량** | 개발 대화로 이미 소모 | 전체 윈도우를 리뷰에 활용 가능 |
| **재현성** | 대화 흐름에 따라 품질 변동 | 동일 입력 → 일관된 리뷰 결과 |

---

## 3. 핵심 원리: Self-Consistency와 독립 샘플링

동일 모델이라도 **독립된 inference session**에서 실행하면 사실상 다른 "심사자"가 됩니다.

### 관련 AI 연구

| 연구 | 핵심 발견 |
|------|-----------|
| **Self-Consistency (Wang et al., 2022)** | 동일 문제에 대해 여러 독립 샘플링 경로를 만들면 정확도가 올라감 |
| **Constitutional AI의 critique 단계** | 생성과 평가를 분리하면 자기 수정 능력이 향상 |
| **LLM-as-Judge 패러다임** | 평가 전용 프롬프트는 범용 프롬프트 대비 평가 일관성이 높음 |

### 왜 독립 세션이 더 나은가

```
주 에이전트 (같은 세션):
  [코드 생성 컨텍스트] → [리뷰 요청]
  → 자신의 생성 패턴을 기억하고 있어 blind spot 발생
  → Confirmation Bias: "내가 이렇게 만들었으니 맞을 것"

별도 에이전트 (독립 세션):
  [리뷰 전용 시스템 프롬프트] → [코드만 입력]
  → 생성 과정을 모르므로 순수하게 코드만 평가
  → 다른 sampling path에서 문제 발견 확률 증가
```

---

## 4. 실무 적용

### Claude Code에서의 구현

```
.claude/agents/quality-reviewer.md    # 품질 검토 전용 에이전트
```

에이전트 정의 예시:
```markdown
---
name: quality-reviewer
description: 프론트엔드 코드 품질을 6-Layer 기준으로 검토하는 전용 에이전트
---

당신은 프론트엔드 품질 검토 전문가입니다.
코드를 받으면 다음 6개 Layer로 평가하세요...
```

### 워크플로우

```
1. 개발자가 주 에이전트에게 코드 작성 지시
2. 코드 완성 후 품질 에이전트에게 검토 위임
3. 품질 에이전트가 독립된 컨텍스트에서 6-Layer 평가 실행
4. 결과를 개발자에게 반환
```

---

## 참고 문헌

- Wang, X. et al. (2022). "Self-Consistency Improves Chain of Thought Reasoning in Language Models"
- Bai, Y. et al. (2022). "Constitutional AI: Harmlessness from AI Feedback" — Anthropic
- Zheng, L. et al. (2023). "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena"
- Liu, N. F. et al. (2023). "Lost in the Middle: How Language Models Use Long Contexts"
