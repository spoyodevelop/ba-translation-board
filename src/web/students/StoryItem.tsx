import type { Board } from "../../shared/boards.ts";
import type { Post } from "../../shared/post.ts";
import { PostGroupItem } from "../components/PostGroupItem";
import type { Story } from "./studentStories.ts";

export type OpenStoryPost = (board: Board, post: Post) => void;

// 학생을 이미 고른 자리라 목록을 좁히는 뱃지와 작가 버튼은 뺀다.
export function StoryItem({
  story,
  visitedPostIds,
  onOpenPost,
}: {
  story: Story;
  visitedPostIds: Set<string>;
  onOpenPost: OpenStoryPost;
}) {
  return (
    <PostGroupItem
      posts={story.posts}
      artists={[]}
      selectedArtist={null}
      onSelectArtist={() => {}}
      badges={[]}
      selectedBadge={null}
      onSelectBadge={() => {}}
      promo={null}
      visitedPostIds={visitedPostIds}
      onOpenPost={(post) => onOpenPost(story.board, post)}
      onOpenPromoCard={() => {}}
    />
  );
}
