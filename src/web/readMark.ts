type ListedGroup = { posts: { id: string }[]; publishedAt: number };

// 지난 방문에 연 글 아래는 열지 않았어도 읽은 것으로 친다. readUntil은 그때 연 묶음 중 가장 최신 것의 시각이다.
// 위치가 아니라 시각이라, 읽은 글이 다른 사이트에 다시 올라와 목록 위로 가도 기준이 따라가지 않는다.
export function isUnread(
  group: ListedGroup,
  visitedPostIds: Set<string>,
  readUntil: number | null,
): boolean {
  if (readUntil !== null && group.publishedAt <= readUntil) return false;
  return !group.posts.some((post) => visitedPostIds.has(post.id));
}

export type ReadMark = { index: number; unreadAbove: number };

// 최신순 목록에서 읽은 것으로 치는 첫 묶음의 위치다. 그 위에 안 읽은 글이 없으면 선을 둘 이유가 없어 null이다.
export function findReadMark(
  groups: ListedGroup[],
  visitedPostIds: Set<string>,
  readUntil: number | null,
): ReadMark | null {
  if (readUntil === null) return null;
  const index = groups.findIndex((group) => group.publishedAt <= readUntil);
  if (index === -1) return null;
  const unreadAbove = groups
    .slice(0, index)
    .filter((group) => isUnread(group, visitedPostIds, readUntil)).length;
  if (unreadAbove === 0) return null;
  return { index, unreadAbove };
}
