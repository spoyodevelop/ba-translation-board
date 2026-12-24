import type { Board } from "../shared/boards.ts";
import type { Post, Source } from "../shared/post";
import type { BadgeKind } from "./badges.ts";

declare global {
  interface Window {
    // 운영 빌드에서만 index.html에 Google 태그가 들어간다(vite.config.ts).
    gtag?: (...args: unknown[]) => void;
  }
}

// 사이트를 어떻게 쓰는지만 집계한다. 누가 무엇을 읽고 찾았는지 드러나는 값
// (글 ID, 제목, 검색어, 방문 기록, 작가, 팔로우한 작가)은 보내지 않는다.
// 열린 글 주소는 GA 향상된 측정의 외부 클릭(link_url)이 따로 수집한다.
// 파라미터 이름은 GA4 맞춤 측정기준으로 등록하므로, 바꾸면 GA 관리 화면의 등록도 함께 바꾼다.

// 목록이 아는 정보다. 탭은 목록 바깥에서 채운다.
export type OpenedPost = {
  post: Post;
  groupSize: number;
  position: number;
  page: number;
  filtered: boolean;
};

export type OpenPostEvent = OpenedPost & { board: Board };

export function openPostParams(event: OpenPostEvent) {
  return {
    board: event.board,
    post_source: event.post.source,
    group_size: event.groupSize,
    list_position: event.position,
    page: event.page,
    filtered: event.filtered,
  };
}

// 글을 하나씩 넘겨 읽는지, 날짜·끝 페이지로 건너뛰는지를 본다.
// 날짜로 이동은 고른 날짜를 보내지 않는다. 어느 페이지에서 어느 페이지로 갔는지만으로 건너뛴 거리를 본다.
export type PageMove = "first" | "previous" | "next" | "last" | "date";

export type PageChange = {
  move: PageMove;
  fromPage: number;
  toPage: number;
  totalPages: number;
  filtered: boolean;
};

export type PageChangeEvent = PageChange & { board: Board };

export function pageChangeParams(event: PageChangeEvent) {
  return {
    board: event.board,
    page_move: event.move,
    from_page: event.fromPage,
    page: event.toPage,
    total_pages: event.totalPages,
    filtered: event.filtered,
  };
}

// 추천컷은 목록에서 고른 값만 보낸다. 직접 입력한 숫자는 "custom"으로 묶는다.
export type SearchEvent = {
  board: Board;
  hasQuery: boolean;
  minRecommend: string;
};

export function searchParams(event: SearchEvent) {
  return {
    board: event.board,
    has_query: event.hasQuery,
    min_recommend: event.minRecommend || "none",
  };
}

// 어느 작가인지는 보내지 않는다. 작가 하나를 봤는지 팔로우한 작가 전부를 봤는지와 보인 묶음 수만 본다.
export type ArtistFilterEvent = {
  board: Board;
  mode: "artist" | "followed";
  groupCount: number;
};

export function artistFilterParams(event: ArtistFilterEvent) {
  return {
    board: event.board,
    filter_mode: event.mode,
    group_count: event.groupCount,
  };
}

// 팔로우한 작가도 보내지 않는다. 팔로우 기능을 쓰는지만 본다.
export type FollowArtistEvent = { board: Board; action: "follow" | "unfollow" };

export function followArtistParams(event: FollowArtistEvent) {
  return { board: event.board, action: event.action };
}

// 캐릭터와 단체는 게임에 나오는 공개 정보라 어느 뱃지인지 보낸다. 고른 때만 보내고 풀 때는 보내지 않는다.
export type BadgeFilterEvent = {
  board: Board;
  badgeKind: BadgeKind;
  badgeId: string;
  groupCount: number;
};

export function badgeFilterParams(event: BadgeFilterEvent) {
  return {
    board: event.board,
    badge_kind: event.badgeKind,
    badge_id: event.badgeId,
    group_count: event.groupCount,
  };
}

// 명부에서 학생 페이지를 연 것이다. 학생은 공개 정보라 뱃지와 같은 이름으로 보낸다.
export type ViewStudentEvent = { studentId: string };

export function viewStudentParams(event: ViewStudentEvent) {
  return { badge_kind: "character", badge_id: event.studentId };
}

// 명부에서 연 글이다. 탭 목록의 순서·페이지 통계와 섞이지 않게 open_post와 나눈다.
// 어느 학생 페이지였는지는 보내지 않는다.
export type OpenStudentPostEvent = { board: Board; source: Source };

export function openStudentPostParams(event: OpenStudentPostEvent) {
  return { board: event.board, post_source: event.source };
}

// 홍보 탭에서 고른 보기다. 보기 ID는 전체·관심 작가·선입금·통판·공개된 행사뿐이라 그대로 보낸다.
export type PromoFilterEvent = { view: string; promoCount: number };

export function promoFilterParams(event: PromoFilterEvent) {
  return { promo_view: event.view, promo_count: event.promoCount };
}

// 홍보 카드에서 바깥으로 나간 링크다. 어느 홍보인지, 어느 작가인지, 어떤 판매 폼인지는 보내지 않는다.
export type PromoLinkKind = "cover" | "post" | "order_form";

// 카드 목록이 아는 정보다. 고른 보기는 목록 바깥에서 채운다.
export type OpenedPromo = {
  link: PromoLinkKind;
  source: Source;
  position: number;
};

export type OpenPromoEvent = OpenedPromo & { view: string };

export function openPromoParams(event: OpenPromoEvent) {
  return {
    promo_view: event.view,
    promo_link: event.link,
    post_source: event.source,
    list_position: event.position,
  };
}

// 홍보의 관심 작가도 팔로우처럼 누구인지 보내지 않는다. 기능을 쓰는지만 본다.
export type FavoritePromoArtistEvent = { action: "add" | "remove" };

export function favoritePromoArtistParams(event: FavoritePromoArtistEvent) {
  return { action: event.action };
}

// 창작 글에 붙은 홍보를 눌러 홍보 탭으로 넘어간 것이다. 어느 작가의 홍보인지는 보내지 않는다.
export type OpenPromoCardEvent = { board: Board; position: number };

export function openPromoCardParams(event: OpenPromoCardEvent) {
  return { board: event.board, list_position: event.position };
}

// 행사는 공개된 일정이라 어느 행사의 안내를 열었는지 보낸다.
export type OpenDoujinEventEvent = { eventId: string };

export function openDoujinEventParams(event: OpenDoujinEventEvent) {
  return { event_id: event.eventId };
}

// '불편한 점이 있나요?' 버튼으로 받은 신고다. 무엇이 불편했는지는 고른 이유로만 받고 직접 쓴 글은 받지 않는다.
// 어떤 작가·뱃지였는지는 빼고, 필터를 켠 상태였는지와 목록 상태만 붙여 재현할 단서로 쓴다.
// 화면·속도 문제는 따로 받지 않는다. 자세한 상황은 어차피 구글 폼으로 받으므로 "other"로 모은다.
export const issueReasons = ["wrong_group", "wrong_badge", "missing_post", "other"] as const;
export type IssueReason = (typeof issueReasons)[number];

export type ListState = "loading" | "error" | "empty" | "ready";

export type ReportIssueEvent = {
  board: Board;
  reason: IssueReason;
  artistFilter: "none" | "artist" | "followed";
  hasBadge: boolean;
  listState: ListState;
};

export function reportIssueParams(event: ReportIssueEvent) {
  return {
    board: event.board,
    report_reason: event.reason,
    filter_mode: event.artistFilter,
    has_badge: event.hasBadge,
    list_state: event.listState,
  };
}

// 태그가 없으면(로컬·Preview·광고 차단) 보내지 않는다. 링크 이동이나 화면 동작은 막지 않는다.
function send(name: string, params: Record<string, string | number | boolean>) {
  window.gtag?.("event", name, params);
}

export function trackOpenPost(event: OpenPostEvent) {
  send("open_post", openPostParams(event));
}

export function trackPageChange(event: PageChangeEvent) {
  send("change_page", pageChangeParams(event));
}

export function trackSearch(event: SearchEvent) {
  send("search", searchParams(event));
}

export function trackArtistFilter(event: ArtistFilterEvent) {
  send("filter_artist", artistFilterParams(event));
}

export function trackBadgeFilter(event: BadgeFilterEvent) {
  send("filter_badge", badgeFilterParams(event));
}

export function trackFollowArtist(event: FollowArtistEvent) {
  send("follow_artist", followArtistParams(event));
}

export function trackViewStudent(event: ViewStudentEvent) {
  send("view_student", viewStudentParams(event));
}

export function trackOpenStudentPost(event: OpenStudentPostEvent) {
  send("open_student_post", openStudentPostParams(event));
}

export function trackPromoFilter(event: PromoFilterEvent) {
  send("filter_promo", promoFilterParams(event));
}

export function trackOpenPromo(event: OpenPromoEvent) {
  send("open_promo", openPromoParams(event));
}

export function trackFavoritePromoArtist(event: FavoritePromoArtistEvent) {
  send("favorite_promo_artist", favoritePromoArtistParams(event));
}

export function trackOpenPromoCard(event: OpenPromoCardEvent) {
  send("open_promo_card", openPromoCardParams(event));
}

export function trackOpenDoujinEvent(event: OpenDoujinEventEvent) {
  send("open_doujin_event", openDoujinEventParams(event));
}

export function trackReportIssue(event: ReportIssueEvent) {
  send("report_issue", reportIssueParams(event));
}
