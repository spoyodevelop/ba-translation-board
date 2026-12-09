import type { Source } from "../shared/post";

export const sources: Record<Source, { label: string }> = {
  arca: { label: "아카라이브" },
  dc: { label: "디시인사이드" },
};

export const pageSize = 25;

// 헤더의 피드백 링크와 '불편한 점이 있나요?' 안내가 같은 폼으로 보낸다.
export const feedbackFormUrl =
  "https://docs.google.com/forms/d/e/1FAIpQLSftlkmTksHwXPbK2RoSLwCRtPJXwMLnxS_fE62yh7EByvEH5Q/viewform";

// 작성자가 자기 글을 이 사이트 목록에서 내려 달라고 요청하는 폼이다. 처리할 때 원문 링크로 글을 찾으므로 피드백 폼과 따로 둔다.
export const takedownFormUrl =
  "https://docs.google.com/forms/d/e/1FAIpQLScxf8dpGPNlrT0F8b_OC1S02nvfsCUA2AZyd3Km2YlnaONUFQ/viewform";
