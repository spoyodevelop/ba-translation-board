import { useEffect } from "react";
import type { BadgeCatalog } from "../badges.ts";
import { searchForQuiz } from "../boardAddress.ts";
import type { TabId } from "../boardAddress.ts";
import { AnalyticsNotice } from "../components/AnalyticsNotice";
import { AppHeader } from "../components/AppHeader";
import { BoardTabs } from "../components/BoardTabs";
import { Shell } from "../components/Shell";
import { useCanonicalSearch } from "../hooks/useCanonicalSearch.ts";
import type { usePersonalState } from "../hooks/usePersonalState";
import { RandomQuiz } from "./RandomQuiz";
import { useStudentStories } from "./useStudentStories.ts";

export function QuizPage({
  personal,
  badgeCatalog,
  onSelectTab,
  onOpenRecap,
}: {
  personal: ReturnType<typeof usePersonalState>;
  badgeCatalog: BadgeCatalog;
  onSelectTab: (tab: TabId) => void;
  onOpenRecap: () => void;
}) {
  const { stories, loading, hasError } = useStudentStories(badgeCatalog);
  useEffect(() => {
    document.title = "블루아카이브 학생 퀴즈 | 번역·창작 모아보기";
  }, []);
  useCanonicalSearch(searchForQuiz());

  return (
    <Shell>
      <AppHeader
        eyebrow="BLUE ARCHIVE QUIZ"
        title="블루아카이브 학생 퀴즈"
        onOpenRecap={onOpenRecap}
      />
      <BoardTabs selected={null} onSelect={onSelectTab} />
      {personal.error && <p role="alert">{personal.error}</p>}
      {hasError && (
        <p role="alert">일부 글을 불러오지 못해 글 수가 실제보다 적을 수 있어요.</p>
      )}
      {loading && <p role="status">불러오는 중…</p>}
      {!loading && (
        <RandomQuiz
          stories={stories}
          visitedPostIds={personal.visits}
          onOpenPost={(_board, post) => personal.markVisited(post.id)}
        />
      )}
      <AnalyticsNotice />
    </Shell>
  );
}
