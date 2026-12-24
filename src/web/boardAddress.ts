// 탭·작가 필터·뱃지는 새로고침과 공유한 링크가 같은 목록을 열도록 주소에 둔다.
// 주소가 유일한 원본이고, 파라미터 이름과 파라미터 사이의 전이 규칙은 이 파일만 안다.
import { boardConfigs, legacyBoard } from "../shared/boards.ts";
import type { Board } from "../shared/boards.ts";
import type { Badge, BadgeCatalog, BadgeKind } from "./badges.ts";

const tabParam = "tab";
const promoTabValue = "promo";
const promoParam = "promo";
const studentsTabValue = "students";
// 퀴즈는 탭이 아니지만 다른 탭으로 가면 함께 지워지도록 같은 파라미터를 쓴다.
const quizTabValue = "quiz";
const studentParam = "student";
const artistParam = "artist";
const badgeParam = "badge";
const viewParam = "view";
const recap2026Value = "recap-2026";
const allStudentsValue = "all";
const studentQuizValue = "quiz";
// 기존 board 탭은 예전 주소(/) 그대로 둔다.
const defaultBoard = legacyBoard;
// 팔로우한 작가 전부를 보는 값이다. 작가 키에는 항상 `:`가 있어 겹치지 않는다.
const followedArtistsValue = "followed";
// 이름을 바꾸기 전에 공유된 group: 링크.
const legacyBadgeKinds: Record<string, BadgeKind> = { group: "club" };

// 홍보와 학생 명부는 글 목록이 아니라 Board에 넣지 않고 탭으로만 둔다.
export type TabId = Board | typeof promoTabValue | typeof studentsTabValue;

export type ArtistFilter =
  | { kind: "artist"; key: string }
  | { kind: "followed" };

function withParams(search: string, update: (params: URLSearchParams) => void) {
  const params = new URLSearchParams(search);
  update(params);
  const query = params.toString();
  if (!query) return "";
  return `?${query}`;
}

export function boardFromSearch(search: string): Board {
  const value = new URLSearchParams(search).get(tabParam);
  if (value && value in boardConfigs) return value as Board;
  return defaultBoard;
}

export function searchForBoard(search: string, board: Board): string {
  return withParams(search, (params) => {
    // 작가는 탭마다 다르므로 탭을 바꾸면 작가 필터를 지운다. 캐릭터 뱃지는 탭과 상관없어 남긴다.
    params.delete(artistParam);
    params.delete(promoParam);
    params.delete(studentParam);
    params.delete(viewParam);
    if (board === defaultBoard) params.delete(tabParam);
    else params.set(tabParam, board);
  });
}

export function isPromoTabFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(tabParam) === promoTabValue;
}

// 창작 글에서 넘어오면 그 작가의 홍보를 가리킨다.
export function promoFromSearch(search: string): string | null {
  return new URLSearchParams(search).get(promoParam);
}

export function searchForPromo(promoId?: string): string {
  const params = new URLSearchParams({ [tabParam]: promoTabValue });
  if (promoId) params.set(promoParam, promoId);
  return `?${params}`;
}

export function isStudentsTabFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(tabParam) === studentsTabValue;
}

export function studentFromSearch(search: string): string | null {
  return new URLSearchParams(search).get(studentParam);
}

// 전체 목록을 주소에 둬야 학생을 보고 뒤로 왔을 때 질문이 아니라 보던 목록으로 돌아온다.
export function isAllStudentsFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(viewParam) === allStudentsValue;
}

export function searchForAllStudents(): string {
  return `?${new URLSearchParams({ [tabParam]: studentsTabValue, [viewParam]: allStudentsValue })}`;
}

export function isStudentQuizFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(viewParam) === studentQuizValue;
}

// 첫 화면에서 고른 학생은 프로필보다 퀴즈를 먼저 연다. 뱃지나 결산에서 온 사람은 바로 프로필을 본다.
export function searchForStudentQuiz(studentId: string): string {
  const params = new URLSearchParams({
    [tabParam]: studentsTabValue,
    [studentParam]: studentId,
    [viewParam]: studentQuizValue,
  });
  return `?${params}`;
}

// 학생을 고르지 않으면 어떤 학생을 좋아하는지 묻는 첫 화면이다.
export function searchForStudents(studentId?: string): string {
  const params = new URLSearchParams({ [tabParam]: studentsTabValue });
  if (studentId) params.set(studentParam, studentId);
  return `?${params}`;
}

export function isQuizFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(tabParam) === quizTabValue;
}

export function searchForQuiz(): string {
  return `?${new URLSearchParams({ [tabParam]: quizTabValue })}`;
}

export function searchForTab(search: string, tab: TabId): string {
  if (tab === promoTabValue) return searchForPromo();
  if (tab === studentsTabValue) return searchForStudents();
  return searchForBoard(search, tab);
}

export function artistFilterFromSearch(search: string): ArtistFilter | null {
  const value = new URLSearchParams(search).get(artistParam);
  if (!value) return null;
  if (value === followedArtistsValue) return { kind: "followed" };
  return { kind: "artist", key: value };
}

export function searchForArtistFilter(
  search: string,
  filter: ArtistFilter | null,
): string {
  return withParams(search, (params) => {
    if (filter === null) params.delete(artistParam);
    else if (filter.kind === "followed") params.set(artistParam, followedArtistsValue);
    else params.set(artistParam, filter.key);
  });
}

export function badgeFromSearch(search: string, catalog: BadgeCatalog): Badge | null {
  const value = new URLSearchParams(search).get(badgeParam);
  if (!value) return null;
  const [rawKind, id] = value.split(":");
  let kind: BadgeKind | null = null;
  if (rawKind === "character" || rawKind === "club") kind = rawKind;
  else if (Object.hasOwn(legacyBadgeKinds, rawKind)) kind = legacyBadgeKinds[rawKind];
  if (kind === null || !id) return null;
  return catalog.lookup(kind, id);
}

export function searchForBadge(search: string, badge: Badge | null): string {
  return withParams(search, (params) => {
    if (badge === null) params.delete(badgeParam);
    else params.set(badgeParam, `${badge.kind}:${badge.id}`);
  });
}

export function isRecapFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(viewParam) === recap2026Value;
}

export function searchForRecap(): string {
  return `?${viewParam}=${recap2026Value}`;
}

export function searchForBoardFromRecap(target?: {
  badge?: { kind: BadgeKind; id: string };
  artistKey?: string;
}): string {
  const params = new URLSearchParams();
  if (target?.badge) params.set(badgeParam, `${target.badge.kind}:${target.badge.id}`);
  if (target?.artistKey) params.set(artistParam, target.artistKey);
  const query = params.toString();
  return query ? `?${query}` : "";
}
