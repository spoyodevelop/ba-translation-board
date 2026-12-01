---
name: clean-refactoring
description: 코드를 리팩터링하거나 구조를 점검할 때 사용한다. 같은 조건 분기가 여러 파일에 퍼졌거나, 모듈 내부 상태·setter가 바깥으로 노출됐거나, 제어 흐름·주석·optional 타입을 정리할 때 적용한다.
---

# 리팩터링 평가 기준

저결합 고응집을 기준으로 모듈 사이 구조(1차)와 함수 안 가독성(2차)을 점검한다.
취향 수준의 스타일 수정보다, 변경 시 영향 범위와 이해부채를 줄이는 개선에 집중한다.

## 1차 평가: 모듈 사이 구조

어기면 한 곳을 고칠 때 여러 모듈이 함께 흔들린다. 해석이 갈리기 쉬워 규칙마다 ❌/✅ 예시를 둔다.

### 1. 상태는 숨기고 함수로만 협력한다
내부 배열·객체 참조나 raw setter를 노출하면 상태 변경 경로를 추적하기 어렵다.
상태는 소유 모듈(또는 좁은 범위의 Provider) 안에 감추고, 바깥에는 의도가 드러나는 함수만 내보낸다. 컨트롤러에서도 하위 모듈의 내부 상태가 바깥으로 새지 않게 한다.

```ts
// ❌ 내부 상태와 setter가 바깥으로 노출
export const toasts: Toast[] = [];
export function setToasts(next: Toast[]) { /* ... */ }

// ✅ 상태는 숨기고 의도 함수만 노출
let toasts: Toast[] = [];
export function showToast(message: string) { /* ... */ }
export function dismissToast(id: string) { /* ... */ }
```

### 2. 분기는 위에서 한 번 결정한다
같은 기준(`source`, `mode` 등)의 분기가 하류 함수와 여러 파일에 퍼지면 정책 변경 시 온 파일을 뒤져야 한다.
판단 기준은 그 조건을 아는 모듈의 수다.
- 여러 모듈이 같은 조건을 알아야 하면: 진입점이나 컨트롤러에서 한 번 결정해 어댑터·콜백·값을 주입하고, 하류는 결정된 동작만 실행한다.
- 한 모듈만 알면 되는 조건이면: 그 모듈 안에서 닫는다. 바깥에는 결과만 내보내고, 조건이나 내부 키·플래그를 노출하지 않는다.

```ts
// ❌ 하류 함수마다 출처로 다시 분기
async function collect(source: Source) {
  const interval = source === 'dc' ? 3000 : 5000;
  const posts = source === 'dc' ? await fetchDc() : await fetchArca();
  return scheduleNext(posts, source === 'dc' ? 3 : 1, interval);
}

// ✅ 위쪽에서 어댑터를 한 번 고르고 하류에 주입
async function collect(adapter: SourceAdapter) {
  const posts = await adapter.fetch();
  return scheduleNext(posts, adapter.retry, adapter.intervalMs);
}
```

boolean 플래그를 내려보내는 것은 결정이 아니라 결정할 재료를 넘기는 것이다. 하류가 그 플래그로 다시 분기하게 된다.

```tsx
// ❌ 조건을 아래로 흘려 하류가 다시 분기
<List showsAuthor={config.showsAuthor} filter={filter} />
// List 안에서 if (showsAuthor) 로 필터를 적용할지 다시 분기

// ✅ 결정된 결과만 내려보냄
<List filter={config.showsAuthor ? filter : null} />
```

### 3. 중복보다 결합이 위험하다
겉모습이 같아도 변경 이유가 다르거나 층위(수집기 vs UI)가 다르면 중복으로 둔다.
억지로 묶으면 공통 함수 안에 다시 분기가 생기고, 한쪽 변경이 다른 층까지 번진다. 타입 같은 어휘만 공유한다.

```ts
// ❌ 수집 정책과 UI 표현을 한 객체에 묶어 층위를 결합
export const SOURCE_META = {
  dc: { intervalMs: 3000, retry: 3, badgeColor: 'blue' },
  arca: { intervalMs: 5000, retry: 1, badgeColor: 'green' },
};

// ✅ 어휘(타입)만 공유하고, 각 층은 자기 분기를 독립 소유
export type Source = 'dc' | 'arca';
// collector/policy.ts → SOURCE_CRAWL_POLICY
// ui/SourceBadge.tsx  → SOURCE_BADGE_STYLE
```

## 2차 평가: 함수 안 가독성

어겨도 함수 하나 안에서 끝나고 냄새가 분명해 표로만 둔다.

| 항목 | 냄새 (❌) | 개선 기준 (✅) |
|---|---|---|
| **제어 흐름** | 삼항 중첩·체이닝, 가드절을 삼항으로 작성 | 기본값은 `??`, 단순 2택만 1단 삼항, 예외·주요 흐름은 `if` + 조기 반환 |
| **긴 조건식** | `if` 안에 여러 조건이 길게 얽혀 뜻이 안 보임 | 의미가 드러나는 이름의 변수로 분리해 조건문에 넣음 |
| **파일 응집도** | 파일 길이만 보고 한 곳에서만 쓰는 helper를 별도 파일로 쪼갬 | JS 모듈은 한 파일(+관련 상수) 단위. 책임이 같으면 같은 파일 내 함수로만 분리하고, 책임이 다를 때만 파일 분리 |
| **이름 지역성** | 지역 변수에 불필요한 맥락을 덕지덕지 붙이거나, 넓은 스코프 이름을 모호하게 축약 | 좁은 스코프는 맥락을 떼고 과감히 짧게, 모듈 경계를 넘을수록 역할이 드러나게 명확히 |
| **주석 사실 판단** | 코드 동작을 번역한 주석이나 실제 구현과 달라진 낡은 mini-doc | 코드와 대조해 사실 확인 후 동작 설명·낡은 주석은 제거하고, 선택한 이유·정책·외부 제약만 유지 |
| **Optional 제거** | 정책과 제어 흐름이 굳었는데도 필수 값이 `?`로 남아 방어 분기를 만듦 | 필수 타입을 확정해 `?`와 불필요한 방어 분기를 제거 |

## 하지 말아야 할 제안

- **Point-of-no-return 임의 변경 금지**: API·DB 계약처럼 되돌리기 번거로운 변경은 별도 지시가 없는 한 리팩터링에 섞지 않는다.
- **층위 다른 중복 통합 금지**: 수집기와 UI처럼 변경 축이 다른 분기는 같아 보여도 묶지 않는다.
- **이른 추상화 금지**: 분기가 퍼지지 않은 1~2곳의 단순 중복이나 미래 확장을 가정한 간접 층을 만들지 않는다.
- **기계적 파일 쪼개기 금지**: 줄 수만 줄이려고 응집된 코드를 여러 파일로 나누지 않는다.

## 진행 방식

1. 대상 코드를 1차(모듈 사이 구조) → 2차(함수 안 가독성) 순으로 점검해 실제 냄새만 추린다.
2. 변경 이유와 영향 범위를 짧게 짚은 뒤, 작은 단위로 나눠 수정한다.
3. 각 단계마다 `npm run typecheck`와 관련 테스트로 기존 동작을 검증한다.
