// '불편한 점이 있나요?' 버튼을 가린 기한이다. 화면 편의 설정이라 이 브라우저에만 두고 서버로 보내지 않는다.
const hiddenUntilKey = "translation-board-report-button-hidden-until";
// 영영 숨기면 나중에 생긴 문제를 알릴 길이 없어진다. 7일 뒤에 다시 보인다.
const hideDuration = 7 * 24 * 60 * 60 * 1000;

type BrowserStorage = Pick<Storage, "getItem" | "setItem">;

export function createReportButtonVisibility(storage: BrowserStorage, now: () => number) {
  return {
    isHidden(): boolean {
      const until = Number(storage.getItem(hiddenUntilKey));
      return Number.isFinite(until) && until > now();
    },
    hideForSevenDays() {
      storage.setItem(hiddenUntilKey, String(now() + hideDuration));
    },
  };
}
