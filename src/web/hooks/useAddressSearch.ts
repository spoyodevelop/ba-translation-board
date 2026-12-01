import { useSyncExternalStore } from "react";

// 주소를 state로 복사해 두지 않고 매 렌더마다 주소에서 읽는다.
// 복사본이 여럿이면 한 훅이 바꾼 파라미터를 다른 훅이 모른 채 옛 값을 보여 준다.
const listeners = new Set<() => void>();

// 뒤로 가기와 navigateSearch 모두 이 한 곳에서 구독자에게 알린다.
function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("popstate", notify);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("popstate", notify);
  };
}

// React는 스냅샷이 바뀌었는지 ===로 비교한다. 매번 새 객체를 돌려주면 렌더가 끝나지 않으므로 문자열 그대로 준다.
function currentSearch() {
  return window.location.search;
}

export function useAddressSearch(): string {
  return useSyncExternalStore(subscribe, currentSearch);
}

// 주소를 바꾸는 유일한 길이다. pushState는 popstate를 일으키지 않으므로 직접 알린다.
export function navigateSearch(next: (search: string) => string) {
  const search = next(window.location.search);
  if (search === window.location.search) return;
  window.history.pushState(null, "", `${window.location.pathname}${search}`);
  notify();
}
