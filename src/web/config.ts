import type { Source } from "../shared/post";

export const sources: Record<Source, { label: string }> = {
  arca: { label: "아카라이브" },
  dc: { label: "디시인사이드" },
};

export const pageSize = 25;

// 헤더의 피드백 링크와 '불편한 점이 있나요?' 안내가 같은 폼으로 보낸다.
export const feedbackFormUrl =
  "https://docs.google.com/forms/d/e/1FAIpQLSftlkmTksHwXPbK2RoSLwCRtPJXwMLnxS_fE62yh7EByvEH5Q/viewform";
