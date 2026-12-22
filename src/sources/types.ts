export type OriginalSource = {
  key: `x:${string}` | `pixiv:${string}`;
  url: string;
};

export type SourceLookupResult =
  | { kind: "found"; sources: OriginalSource[]; imageUrl?: string }
  | { kind: "none"; sources: []; imageUrl?: string }
  // deferred는 사이트가 막혀 요청을 쉬는 중이라는 뜻이다. 글의 문제가 아니므로 나중에 다시 조회한다.
  | { kind: "failed"; error: string; status?: number | null; deferred?: true };

export type SourceLookupSuccess = Exclude<
  SourceLookupResult,
  { kind: "failed" }
>;
