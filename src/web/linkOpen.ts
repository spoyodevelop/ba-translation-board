import type { MouseEvent } from "react";

// 가운데 버튼으로 새 탭에 여는 것은 click이 아니라 auxclick으로 온다. 둘 다 링크를 연 것으로 센다.
export function onLinkOpen(open: () => void) {
  return {
    onClick: open,
    onAuxClick: (event: MouseEvent) => {
      if (event.button === 1) open();
    },
  };
}
