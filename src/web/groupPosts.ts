import type { PostArtist } from "../database/boardSnapshot.ts";
import type { Post } from "../shared/post.ts";
import type { Badge, BadgeCatalog } from "./badges.ts";

// 탭 목록의 한 줄이다. 같은 글로 판정된 묶음이거나 글 하나다.
export type PostGroup = {
  key: string;
  posts: Post[];
  artists: { key: string; name: string }[];
  badges: Badge[];
  publishedAt: number;
};

// 명부의 글 수가 탭의 묶음 수와 어긋나지 않도록 탭과 명부가 같은 묶기를 쓴다.
export function groupPosts(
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
