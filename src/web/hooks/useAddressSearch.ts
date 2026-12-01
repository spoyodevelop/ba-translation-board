import { useSyncExternalStore } from "react";

// 주소를 state로 복사해 두지 않고 매 렌더마다 주소에서 읽는다.
// 복사본이 여럿이면 한 훅이 바꾼 파라미터를 다른 훅이 모른 채 옛 값을 보여 준다.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function currentSearch() {
  return window.location.search;
}

export function useAddressSearch(): string {
  return useSyncExternalStore(subscribe, currentSearch);
}

// 주소를 바꾸는 유일한 길이다. pushState는 popstate를 일으키지 않으므로 구독자에게 직접 알린다.
export function navigateSearch(next: (search: string) => string) {
  const search = next(window.location.search);
  if (search === window.location.search) return;
  window.history.pushState(null, "", `${window.location.pathname}${search}`);
  for (const listener of listeners) listener();
}
