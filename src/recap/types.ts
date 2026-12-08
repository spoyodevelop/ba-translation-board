export type RankedItem = {
  id: string;
  name: string;
  count: number;
  school?: string | null;
};

export type MonthlyHighlight = {
  month: string; // YYYY-MM
  label: string; // e.g. "2026년 9월"
  totalStories: number;
  topCharacters: RankedItem[];
};

export type DuoItem = {
  firstId: string;
  firstName: string;
  secondId: string;
  secondName: string;
  count: number;
};

export type ArtistSpotlight = {
  key: string;
  name: string;
  works: number;
};

export type CharacterSpotlight = {
  id: string;
  name: string;
  school: string | null;
  rank: number;
  totalCount: number;
  translationCount: number;
  creativeCount: number;
  peakWeek: {
    weekStart: string; // YYYY-MM-DD
    count: number;
  } | null;
  friends: { id: string; name: string; count: number }[];
  artists: ArtistSpotlight[];
};

export type RecapSummary = {
  generatedAt: string;
  period: {
    startDate: string;
    endDate: string;
    creativeStartDate: string;
  };
  totals: {
    stories: number;
    translationStories: number;
    creativeStories: number;
    posts: number;
    matchedCharacters: number;
    unifiedArtists: number;
  };
  rankings: {
    overall: RankedItem[];
    translation: RankedItem[];
    creative: RankedItem[];
  };
  monthly: MonthlyHighlight[];
  schools: {
    id: string;
    name: string;
    count: number;
  }[];
  duos: DuoItem[];
  clubs: RankedItem[];
  hourly: {
    translation: number[];
    creative: number[];
  };
  characterSpotlights: Record<string, CharacterSpotlight>;
};

/**
 * Compact browser-only index for computing a user's personal recap from localStorage visits.
 * Keeps bundle size tiny by storing string tables once and referencing indices per post ID.
 */
export type VisitIndex = {
  characters: { id: string; name: string; school: string | null; globalRank: number }[];
  clubs: { id: string; name: string }[];
  artists: { key: string; name: string }[];
  months: string[]; // e.g. ["2026-09", "2026-10", "2026-11", "2026-12"]
  // postId -> [board (0=translation, 1=creative), bundleKey, monthIdx, charIndices[], clubIndices[], artistIndices[]]
  posts: Record<string, [0 | 1, string, number, number[], number[], number[]]>;
};
