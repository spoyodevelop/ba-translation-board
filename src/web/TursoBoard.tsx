import { useEffect, useMemo } from "react";
import styled from "@emotion/styled";
import { AnalyticsNotice } from "./components/AnalyticsNotice";
import { AppHeader } from "./components/AppHeader";
import { SourceLinks } from "./components/SourceLinks";
import { BoardTabs } from "./components/BoardTabs";
import { useBoardTab } from "./hooks/useBoardTab";
import {
  artistFilterFromSearch,
  badgeFromSearch,
  isPromoTabFromSearch,
  isQuizFromSearch,
  isRecapFromSearch,
  isStudentsTabFromSearch,
  searchForBoard,
  searchForBoardFromRecap,
  searchForRecap,
  searchForTab,
} from "./boardAddress.ts";
import { navigateSearch, useAddressSearch } from "./hooks/useAddressSearch.ts";
import { Recap2026Page } from "./recap/Recap2026Page.tsx";
import { IssueReportButton } from "./components/IssueReportButton";
import { PostBoard } from "./components/PostBoard";
import { PromoPage } from "./components/PromoPage";
import { QuizPage } from "./students/QuizPage";
import { StudentsPage } from "./students/StudentsPage";
import { Shell } from "./components/Shell";
import { createBadgeCatalog } from "./badges.ts";
import { isComicTitle } from "./comicTitles.ts";
import { characterAliases, characters } from "../characters/characterList.ts";
import { clubs } from "../characters/clubList.ts";
import { createBadgeMatcher } from "../characters/matchBadges.ts";
import { titleWords } from "../characters/titleWords.ts";
import { useTursoBoard } from "./hooks/useTursoBoard";
import { usePersonalState } from "./hooks/usePersonalState";
import { useCanonicalSearch } from "./hooks/useCanonicalSearch.ts";
import { usePromos } from "./hooks/usePromos.ts";
import { createPromoFinder } from "../promo/promoAuthors.ts";
import { mergePostGroups } from "../grouping/postGroups.ts";
import {
  trackArtistFilter,
  trackBadgeFilter,
  trackFollowArtist,
  trackOpenPost,
  trackOpenPromoCard,
  trackPageChange,
  trackReportIssue,
  trackSearch,
} from "./analytics.ts";
import type { IssueReason, ListState, OpenedPost } from "./analytics.ts";
import { colors } from "./theme";
import { boardConfigs } from "../shared/boards.ts";
import { postRetentionMonths } from "../shared/post.ts";

const koreanDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeZone: "Asia/Seoul",
});


// 캐시를 탭 전환과 목록 갱신 사이에 함께 쓰도록 앱에서 한 번만 만든다.
const badgeCatalog = createBadgeCatalog({
  matchTitle: createBadgeMatcher({ characters, aliases: characterAliases, clubs, words: titleWords }),
  characters,
  clubs,
});

function openRecap() {
  navigateSearch(() => searchForRecap());
  window.scrollTo({ top: 0 });
}

export function TursoBoard() {
  const search = useAddressSearch();
  const personal = usePersonalState();

  if (isRecapFromSearch(search)) {
    return (
      <Recap2026Page
        visitedPostIds={personal.visits}
        followedArtistCount={personal.followedArtists.length}
        onBackToBoard={() => {
          navigateSearch(() => searchForBoardFromRecap());
          window.scrollTo({ top: 0 });
        }}
        onOpenCharacter={(characterId) => {
          navigateSearch(() =>
            searchForBoardFromRecap({ badge: { kind: "character", id: characterId } }),
          );
          window.scrollTo({ top: 0 });
        }}
        onOpenClub={(clubId) => {
          navigateSearch(() =>
            searchForBoardFromRecap({ badge: { kind: "club", id: clubId } }),
          );
          window.scrollTo({ top: 0 });
        }}
        onOpenArtist={(artistKey) => {
          navigateSearch(() => searchForBoardFromRecap({ artistKey }));
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  if (isPromoTabFromSearch(search)) {
    return (
      <PromoPage
        search={search}
        personal={personal}
        onSelectTab={(tab) => navigateSearch((current) => searchForTab(current, tab))}
        onOpenRecap={openRecap}
      />
    );
  }

  if (isStudentsTabFromSearch(search)) {
    return (
      <StudentsPage
        search={search}
        personal={personal}
        badgeCatalog={badgeCatalog}
        onSelectTab={(tab) => navigateSearch((current) => searchForTab(current, tab))}
        onOpenRecap={openRecap}
      />
    );
  }

  if (isQuizFromSearch(search)) {
    return (
      <QuizPage
        personal={personal}
        badgeCatalog={badgeCatalog}
        onSelectTab={(tab) => navigateSearch((current) => searchForTab(current, tab))}
        onOpenRecap={openRecap}
      />
    );
  }

  return <BoardView search={search} personal={personal} />;
}

function BoardView({
  search,
  personal,
}: {
  search: string;
  personal: ReturnType<typeof usePersonalState>;
}) {
  const tab = useBoardTab();
  const boardConfig = boardConfigs[tab.board];
  const board = useTursoBoard(boardConfig.board);
  const { promos } = usePromos(boardConfig.showsPromos);
  const findPromo = useMemo(
    () => createPromoFinder(promos, board.snapshot),
    [promos, board.snapshot],
  );
  useEffect(() => {
    document.title = `블루아카이브 ${boardConfig.label} 모아보기 | 블루아카이브 ${boardConfig.label} 탭`;
  }, [boardConfig.label]);
  useCanonicalSearch(searchForBoard("", tab.board));
  const posts = useMemo(
    () => mergePostGroups(board.snapshot.posts, board.snapshot.automaticEdges),
    [board.snapshot],
  );
  // 목록은 화면을 보고 있을 때만 새로 받는다. 켜 둔 탭으로 오랜만에 돌아온 것도 이때 재방문으로 잡힌다.
  useEffect(() => {
    personal.visitBoard(tab.board);
  }, [tab.board, board.snapshot]);
  function openPost(opened: OpenedPost) {
    trackOpenPost({ ...opened, board: tab.board });
    personal.markVisited(opened.post.id);
  }
  let listState: ListState = "ready";
  if (board.snapshot.posts.length === 0) listState = "empty";
  if (board.loading) listState = "loading";
  if (board.error) listState = "error";
  function reportIssue(reason: IssueReason) {
    trackReportIssue({
      board: tab.board,
      reason,
      artistFilter: artistFilterFromSearch(search)?.kind ?? "none",
      hasBadge: badgeFromSearch(search, badgeCatalog) !== null,
      listState,
    });
  }
  // Array.prototype.at이 없는 구형 브라우저(Safari 15.4·Chrome 92 미만)에서도 화면이 깨지지 않게 인덱스로 읽는다.
  const oldestPost = board.snapshot.posts[board.snapshot.posts.length - 1];
  let status = "목록을 불러오는 중…";
  // 새로 연 탭은 글이 있어도 아직 수집에 성공한 기록이 없을 수 있다.
  if (!board.loading) status = "아직 수집 기록이 없어요.";
  if (board.snapshot.updatedAt)
    status = `목록 갱신 · ${new Date(board.snapshot.updatedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}`;
  if (board.error) status = `목록 연결 오류 · ${board.error}`;
  return (
    <Shell>
      <AppHeader
        eyebrow={boardConfig.eyebrow}
        title={`블루아카이브 ${boardConfig.label} 탭 모아보기`}
        onOpenRecap={openRecap}
      />
      <BoardTabs selected={tab.board} onSelect={tab.selectTab} />
      <SourceLinks board={boardConfig} />
      <BoardInfo>
        <p>글은 작성일 기준으로 최근 {postRetentionMonths}개월간 보관해요.</p>
        {oldestPost && (
          <p>가장 오래된 글 {koreanDate.format(new Date(oldestPost.publishedAt))} 작성</p>
        )}
        <p role="status">{status}</p>
      </BoardInfo>
      {personal.error && <Status role="alert">{personal.error}</Status>}
      {/* 탭을 바꾸면 검색어·추천수 조건·페이지를 새로 시작한다. 다른 탭의 조건이 남으면 빈 목록처럼 보인다. */}
      <PostBoard
        key={tab.board}
        posts={posts}
        artists={board.snapshot.artists}
        badgeCatalog={badgeCatalog}
        findPromo={findPromo}
        followedArtists={personal.followedArtists}
        visitedPostIds={personal.visits}
        readUntil={personal.readPlaces[tab.board]?.readUntil ?? null}
        onOpenPost={openPost}
        onReadDownFrom={(groupTime) => personal.openUntil(tab.board, groupTime)}
        onOpenPromoCard={(event) => trackOpenPromoCard({ ...event, board: tab.board })}
        onChangePage={(change) => trackPageChange({ ...change, board: tab.board })}
        onSearch={(search) => trackSearch({ ...search, board: tab.board })}
        onFilterArtist={(event) =>
          trackArtistFilter({ ...event, board: tab.board })
        }
        onFilterBadge={(event) => trackBadgeFilter({ ...event, board: tab.board })}
        onFollowArtist={(artist) => {
          personal.follow(artist);
          trackFollowArtist({ board: tab.board, action: "follow" });
        }}
        onUnfollowArtist={(key) => {
          personal.unfollow(key);
          trackFollowArtist({ board: tab.board, action: "unfollow" });
        }}
        loading={board.loading}
        hasLoadError={Boolean(board.error) && board.snapshot.posts.length === 0}
        loadErrorMessage="목록을 불러오지 못했어요. 잠시 후 다시 접속해 주세요."
        emptyMessage="새 글이 수집되면 여기에 표시돼요."
        showsOriginalArtists={boardConfig.showsOriginalArtists}
        matchComicTitle={boardConfig.showsComicFilter ? isComicTitle : null}
      />
      <AnalyticsNotice />
      <IssueReportButton onReport={reportIssue} />
    </Shell>
  );
}
const BoardInfo = styled.div`
  margin: -12px 0 20px;
  color: ${colors.textMuted};
  font-size: 13px;
  line-height: 1.6;

  p {
    margin: 0;
  }
`;
const Status = styled.p`
  margin: -12px 0 20px;
  color: ${colors.textMuted};
  font-size: 12px;
`;
