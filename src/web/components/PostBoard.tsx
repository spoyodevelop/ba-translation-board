import styled from "@emotion/styled";
import { useMemo, useRef, useState } from "react";
import type { Post } from "../../shared/post";
import { promosShownOnce } from "../../promo/promoViews.ts";
import type { Promo } from "../../promo/types.ts";
import type { PostArtist } from "../../database/boardSnapshot";
import type {
  ArtistFilterEvent,
  BadgeFilterEvent,
  OpenedPost,
  OpenPromoCardEvent,
  PageChange,
  PageMove,
  SearchEvent,
} from "../analytics.ts";
import { useArtistFilter } from "../hooks/useArtistFilter.ts";
import { useBadgeFilter } from "../hooks/useBadgeFilter.ts";
import { isSameBadge } from "../badges.ts";
import type { Badge, BadgeCatalog } from "../badges.ts";
import { BadgeFilterBar } from "./BadgeFilterBar";
import type { ArtistFilter } from "../boardAddress.ts";
import type { FollowedArtist } from "../personalState.ts";
import { ArtistFilterBar } from "./ArtistFilterBar";
import { pageSize } from "../config";
import { dateRange, pageForDate } from "../dateJump.ts";
import { DateJump } from "./DateJump";
import { colors } from "../theme";
import { Pagination } from "./Pagination";
import { PostGroupItem } from "./PostGroupItem";
import type { GroupArtist } from "./PostGroupItem";

type Props = {
  posts: Post[];
  artists: PostArtist[];
  badgeCatalog: BadgeCatalog;
  findPromo: (posts: Post[]) => Promo | null;
  followedArtists: FollowedArtist[];
  visitedPostIds: Set<string>;
  onOpenPost: (opened: OpenedPost) => void;
  onOpenPromoCard: (event: Omit<OpenPromoCardEvent, "board">) => void;
  onChangePage: (change: PageChange) => void;
  onSearch: (search: Omit<SearchEvent, "board">) => void;
  onFilterArtist: (event: Omit<ArtistFilterEvent, "board">) => void;
  onFilterBadge: (event: Omit<BadgeFilterEvent, "board">) => void;
  onFollowArtist: (artist: FollowedArtist) => void;
  onUnfollowArtist: (key: string) => void;
  loading: boolean;
  hasLoadError: boolean;
  loadErrorMessage: string;
  emptyMessage: string;
  showsOriginalArtists: boolean;
  // null이면 '만화만 보기'를 보여 주지 않는다.
  matchComicTitle: ((title: string) => boolean) | null;
};

export function PostBoard({
  posts,
  artists,
  badgeCatalog,
  findPromo,
  followedArtists,
  visitedPostIds,
  onOpenPost,
  onOpenPromoCard,
  onChangePage,
  onSearch,
  onFilterArtist,
  onFilterBadge,
  onFollowArtist,
  onUnfollowArtist,
  loading,
  hasLoadError,
  loadErrorMessage,
  emptyMessage,
  showsOriginalArtists,
  matchComicTitle,
}: Props) {
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<SearchField>("title");
  const [recommendationChoice, setRecommendationChoice] = useState("");
  const [minRecommendations, setMinRecommendations] = useState<number | null>(null);
  const [comicsOnly, setComicsOnly] = useState(false);
  // 만화를 고를 수 없는 board에서는 거르지 않는다.
  let comicFilter: ((title: string) => boolean) | null = null;
  if (comicsOnly) comicFilter = matchComicTitle;
  const { filter: requestedArtistFilter, selectFilter: selectArtistFilter } =
    useArtistFilter();
  // 원작 작가를 보여 주지 않는 board에서는 주소에 작가 필터가 남아 있어도 거르지 않는다.
  let artistFilter: ArtistFilter | null = null;
  if (showsOriginalArtists) artistFilter = requestedArtistFilter;
  let selectedArtistKey: string | null = null;
  if (artistFilter?.kind === "artist") selectedArtistKey = artistFilter.key;
  const { badge: selectedBadge, selectBadge: selectBadgeFilter } = useBadgeFilter(badgeCatalog);
  const hasFilters =
    query !== "" ||
    minRecommendations !== null ||
    artistFilter !== null ||
    selectedBadge !== null ||
    comicFilter !== null;
  const boardRef = useRef<HTMLElement>(null);
  const groups = useMemo(
    () => groupPosts(posts, artists, badgeCatalog),
    [posts, artists, badgeCatalog],
  );
  const artistGroupCounts = useMemo(() => countArtistGroups(groups), [groups]);
  const followedKeys = useMemo(
    () => new Set(followedArtists.map((artist) => artist.key)),
    [followedArtists],
  );
  const filteredGroups = useMemo(() => {
    if (!hasFilters) return groups;
    const needle = query.toLowerCase();
    return groups.filter((group) => {
      if (!matchesArtistFilter(group, artistFilter, followedKeys)) return false;
      const hasSelectedBadge =
        selectedBadge === null ||
        group.badges.some((badge) => isSameBadge(badge, selectedBadge));
      if (!hasSelectedBadge) return false;
      // 묶음의 제목 중 하나에만 만화 표시가 있어도 묶음 전체를 만화로 본다.
      if (comicFilter && !group.posts.some((post) => comicFilter(post.title)))
        return false;
      return group.posts.some((post) => {
        const meetsMinimum = minRecommendations === null ||
          (post.recommendCount != null && post.recommendCount >= minRecommendations);
        return meetsMinimum && matchesQuery(post, searchField, needle);
      });
    });
  }, [
    groups,
    hasFilters,
    query,
    searchField,
    minRecommendations,
    artistFilter,
    followedKeys,
    selectedBadge,
    comicFilter,
  ]);
  // 지금 목록에 그 작가 글이 없으면 팔로우할 때 저장해 둔 이름을 쓴다.
  const selectedArtist = useMemo((): FollowedArtist | null => {
    if (selectedArtistKey === null) return null;
    const found =
      artists.find((artist) => artist.key === selectedArtistKey) ??
      followedArtists.find((artist) => artist.key === selectedArtistKey);
    if (found) return { key: found.key, name: found.name };
    return { key: selectedArtistKey, name: selectedArtistKey };
  }, [artists, followedArtists, selectedArtistKey]);
  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleGroups = filteredGroups.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const firstPosition = (currentPage - 1) * pageSize + 1;
  const visiblePromos = promosShownOnce(visibleGroups.map((group) => findPromo(group.posts)));
  const newestFirstTimes = useMemo(
    () => filteredGroups.map((group) => group.publishedAt),
    [filteredGroups],
  );
  const jumpRange = useMemo(() => dateRange(newestFirstTimes), [newestFirstTimes]);

  function selectArtist(next: ArtistFilter | null) {
    selectArtistFilter(next);
    setPage(1);
    boardRef.current?.scrollIntoView({ block: "start" });
    if (next === null) return;
    const groupCount = groups.filter((group) =>
      matchesArtistFilter(group, next, followedKeys),
    ).length;
    onFilterArtist({ mode: next.kind, groupCount });
  }

  function selectBadge(next: Badge | null) {
    selectBadgeFilter(next);
    setPage(1);
    boardRef.current?.scrollIntoView({ block: "start" });
    if (next === null) return;
    const groupCount = groups.filter((group) =>
      group.badges.some((badge) => isSameBadge(badge, next)),
    ).length;
    onFilterBadge({ badgeKind: next.kind, badgeId: next.id, groupCount });
  }

  // 보고 있는 뱃지를 다시 누르면 전체 보기로 돌아간다.
  function toggleBadge(badge: Badge) {
    const isSelected = selectedBadge !== null && isSameBadge(badge, selectedBadge);
    if (isSelected) selectBadge(null);
    else selectBadge(badge);
  }

  function goToPage(nextPage: number, move: PageMove) {
    setPage(nextPage);
    boardRef.current?.scrollIntoView({ block: "start" });
    onChangePage({
      move,
      fromPage: currentPage,
      toPage: nextPage,
      totalPages,
      filtered: hasFilters,
    });
  }

  // 검색·필터 결과 안에서 이동한다. 기간 밖이거나 입력 중인 날짜는 무시한다.
  function jumpToDate(date: string) {
    const nextPage = pageForDate(newestFirstTimes, date, pageSize);
    if (nextPage !== null) goToPage(nextPage, "date");
  }

  const showPagination = filteredGroups.length > pageSize;

  return (
    <Board ref={boardRef} aria-label="통합 게시판">
      <BoardHeading>
        <h2>{hasFilters ? "검색 결과" : "전체 글"}</h2>
        <span role="status">
          {!hasFilters && `${posts.length}개 · `}{filteredGroups.length}묶음
        </span>
      </BoardHeading>
      <SearchForm
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const nextQuery = String(data.get("query") ?? "").trim();
          setQuery(nextQuery);
          onSearch({ hasQuery: nextQuery !== "", minRecommend: recommendationChoice });
          const minimum = recommendationChoice === "custom"
            ? String(data.get("customMinimum") ?? "")
            : recommendationChoice;
          setMinRecommendations(minimum === "" ? null : Number(minimum));
          setPage(1);
        }}
      >
        <select
          aria-label="검색 대상"
          value={searchField}
          onChange={(event) => {
            setSearchField(event.target.value as SearchField);
            // 입력해 둔 검색어가 있으면 바뀐 대상으로 바로 다시 찾는다.
            const typed = new FormData(event.currentTarget.form!).get("query");
            setQuery(String(typed ?? "").trim());
            setPage(1);
          }}
        >
          {searchFields.map((field) => (
            <option key={field} value={field}>{searchFieldLabels[field]}</option>
          ))}
        </select>
        <input
          type="search"
          name="query"
          aria-label={`${searchFieldLabels[searchField]} 검색`}
          placeholder={`${searchFieldLabels[searchField]} 검색`}
        />
        <select
          aria-label="최소 추천수"
          value={recommendationChoice}
          onChange={(event) => {
            const choice = event.target.value;
            setRecommendationChoice(choice);
            // 직접 입력은 숫자를 넣은 뒤 검색 버튼으로 적용한다. 나머지는 고르는 즉시 검색한다.
            if (choice === "custom") return;
            // 입력해 두고 아직 검색하지 않은 검색어도 검색 버튼을 누른 것처럼 함께 적용한다.
            const typed = new FormData(event.currentTarget.form!).get("query");
            const nextQuery = String(typed ?? "").trim();
            setQuery(nextQuery);
            onSearch({ hasQuery: nextQuery !== "", minRecommend: choice });
            setMinRecommendations(choice === "" ? null : Number(choice));
            setPage(1);
          }}
        >
          <option value="">추천컷</option>
          {[5, 10, 20, 30, 50, 70, 100].map((count) => (
            <option key={count} value={count}>{count}</option>
          ))}
          <option value="custom">기타</option>
        </select>
        {recommendationChoice === "custom" && (
          <input
            type="number"
            name="customMinimum"
            aria-label="최소 추천수 직접 입력"
            placeholder="직접 입력"
            min="0"
            step="1"
            inputMode="numeric"
            required
          />
        )}
        <button type="submit">검색</button>
      </SearchForm>
      {matchComicTitle && (
        <ComicFilterBar>
          <ComicToggle
            type="button"
            aria-pressed={comicsOnly}
            onClick={() => {
              setComicsOnly(!comicsOnly);
              setPage(1);
            }}
          >
            만화만 보기
          </ComicToggle>
          <ComicHint>제목 기준이라 빠지는 만화가 있을 수 있어요.</ComicHint>
        </ComicFilterBar>
      )}
      {showsOriginalArtists && (
        <ArtistFilterBar
          filter={artistFilter}
          selectedArtist={selectedArtist}
          followedArtists={followedArtists}
          onSelect={selectArtist}
          onFollow={onFollowArtist}
          onUnfollow={onUnfollowArtist}
        />
      )}
      {selectedBadge && (
        <BadgeFilterBar badge={selectedBadge} onClear={() => selectBadge(null)} />
      )}
      {showPagination && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
        >
          {jumpRange && <DateJump range={jumpRange} onJump={jumpToDate} />}
        </Pagination>
      )}
      {loading && <State>불러오는 중…</State>}
      {hasLoadError && <State>{loadErrorMessage}</State>}
      {!loading && !hasLoadError && posts.length === 0 && (
        <Empty>
          <strong>아직 모아둔 글이 없어요.</strong>
          <p>{emptyMessage}</p>
        </Empty>
      )}
      {!loading && !hasLoadError && posts.length > 0 && filteredGroups.length === 0 && (
        <Empty><strong>검색 조건에 맞는 글이 없어요.</strong></Empty>
      )}
      {!loading &&
        !hasLoadError &&
        visibleGroups.map((group, index) => (
          <PostGroupItem
            key={group.key}
            posts={group.posts}
            artists={group.artists.map((artist) => ({
              ...artist,
              groupCount: artistGroupCounts.get(artist.key) ?? 1,
              followed: followedKeys.has(artist.key),
            }))}
            selectedArtist={selectedArtistKey}
            onSelectArtist={(key) => selectArtist({ kind: "artist", key })}
            badges={group.badges}
            selectedBadge={selectedBadge}
            onSelectBadge={toggleBadge}
            promo={visiblePromos[index]}
            visitedPostIds={visitedPostIds}
            onOpenPost={(post) =>
              onOpenPost({
                post,
                groupSize: group.posts.length,
                position: firstPosition + index,
                page: currentPage,
                filtered: hasFilters,
              })
            }
            onOpenPromoCard={() =>
              onOpenPromoCard({ position: firstPosition + index })
            }
          />
        ))}
      {showPagination && (
        <Pagination
          bottom
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={goToPage}
        />
      )}
    </Board>
  );
}

type PostGroup = {
  key: string;
  posts: Post[];
  artists: Omit<GroupArtist, "groupCount" | "followed">[];
  badges: Badge[];
  publishedAt: number;
};

function groupPosts(
  posts: Post[],
  postArtists: PostArtist[],
  badgeCatalog: BadgeCatalog,
): PostGroup[] {
  const artistsByPost = new Map<string, PostArtist[]>();
  for (const artist of postArtists) {
    const list = artistsByPost.get(artist.postId) || [];
    list.push(artist);
    artistsByPost.set(artist.postId, list);
  }
  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    const key = post.duplicateGroupId || `post:${post.id}`;
    const group = groups.get(key) || [];
    group.push(post);
    groups.set(key, group);
  }

  return [...groups.entries()]
    .map(([key, groupedPosts]) => ({
      key,
      posts: groupedPosts.sort(
        (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
      ),
      artists: groupArtists(groupedPosts, artistsByPost),
      badges: badgeCatalog.findBadges(groupedPosts),
      publishedAt: Math.max(
        ...groupedPosts.map((post) => Date.parse(post.publishedAt)),
      ),
    }))
    .sort((a, b) => b.publishedAt - a.publishedAt);
}

// 같은 번역이 두 사이트에 올라와 출처가 달라도 작가는 한 번만 보인다.
function groupArtists(
  posts: Post[],
  artistsByPost: Map<string, PostArtist[]>,
): PostGroup["artists"] {
  const artists = new Map<string, string>();
  for (const post of posts) {
    for (const artist of artistsByPost.get(post.id) || []) {
      if (!artists.has(artist.key)) artists.set(artist.key, artist.name);
    }
  }
  return [...artists].map(([key, name]) => ({ key, name }));
}

type SearchField = "title" | "author";

const searchFields: SearchField[] = ["title", "author"];

const searchFieldLabels: Record<SearchField, string> = {
  title: "제목",
  author: "작성자",
};

// 작성자 닉네임은 이미 받은 목록에만 있어 화면에서 거른다. DB를 따로 조회하지 않는다.
function matchesQuery(post: Post, field: SearchField, needle: string): boolean {
  if (field === "author") return post.author?.toLowerCase().includes(needle) ?? false;
  return post.title.toLowerCase().includes(needle);
}

function matchesArtistFilter(
  group: PostGroup,
  filter: ArtistFilter | null,
  followedKeys: Set<string>,
): boolean {
  if (filter === null) return true;
  if (filter.kind === "artist")
    return group.artists.some((artist) => artist.key === filter.key);
  return group.artists.some((artist) => followedKeys.has(artist.key));
}

function countArtistGroups(groups: PostGroup[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const group of groups) {
    for (const artist of group.artists)
      counts.set(artist.key, (counts.get(artist.key) ?? 0) + 1);
  }
  return counts;
}

const Board = styled.section`
  overflow: hidden;
  border: 1px solid ${colors.border};
  border-radius: 16px;
  background: ${colors.surface};
  box-shadow: 0 18px 48px rgb(0 0 0 / 0.28);
`;

const BoardHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22px 24px;
  border-bottom: 1px solid ${colors.border};
  background: ${colors.surfaceRaised};

  h2 {
    margin: 0;
    font-size: 18px;
  }
  h2 {
    color: ${colors.textStrong};
  }
  span {
    color: ${colors.textMuted};
    font-size: 14px;
  }
`;

// 좁은 화면에서도 안내가 버튼 아래로 떨어지지 않고 버튼 옆에서 줄바꿈되게 한다.
const ComicFilterBar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 24px;
  border-bottom: 1px solid ${colors.border};
`;

const ComicToggle = styled.button`
  flex: none;
  padding: 6px 13px;
  border: 1px solid ${colors.border};
  border-radius: 999px;
  background: ${colors.button};
  color: ${colors.text};
  font: inherit;
  font-size: 14px;
  cursor: pointer;

  &:hover {
    background: ${colors.buttonHover};
  }

  &[aria-pressed="true"] {
    border-color: ${colors.accent};
    background: ${colors.accentSurface};
    color: ${colors.accentSurfaceText};
    font-weight: 700;
  }

  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;

const ComicHint = styled.span`
  min-width: 0;
  color: ${colors.textMuted};
  font-size: 12px;
  line-height: 1.5;
  word-break: keep-all;
  text-wrap: balance;
`;

const SearchForm = styled.form`
  display: flex;
  gap: 8px;
  padding: 12px 24px;
  border-bottom: 1px solid ${colors.border};

  flex-wrap: wrap;
  input[type="search"] {
    flex: 1 1 130px;
  }
  input[type="number"] {
    flex: none;
    width: 7em;
  }
  input, select, button {
    padding: 8px 12px;
    border: 1px solid ${colors.border};
    border-radius: 6px;
    color: ${colors.textStrong};
    font: inherit;
  }
  input {
    flex: 1;
    min-width: 0;
    background: ${colors.canvas};
  }
  select, button {
    background: ${colors.button};
    cursor: pointer;
  }
  /* 브라우저 기본 화살표는 오른쪽 테두리에 바짝 붙어 튀어나와 보여서 직접 그리고 여백을 둔다. */
  select {
    appearance: none;
    padding-right: 32px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%239b9da1' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    background-size: 12px 8px;
  }
  /* 브라우저 기본 포커스 테두리는 둥근 모서리와 어긋나 보여서 사이트의 다른 포커스 표시와 맞춘다. */
  input:focus-visible, select:focus-visible, button:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
  }
`;

const State = styled.p`
  padding: 32px 24px;
  color: ${colors.textMuted};
  font-size: 14px;
  line-height: 1.6;
`;

const Empty = styled.div`
  padding: 64px 20px 70px;
  text-align: center;

  strong {
    font-size: 17px;
  }
  strong {
    color: ${colors.textStrong};
  }
  p {
    color: ${colors.textMuted};
    font-size: 14px;
    line-height: 1.6;
  }
`;
