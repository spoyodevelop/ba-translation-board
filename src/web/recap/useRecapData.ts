import { useEffect, useMemo, useState } from "react";
import { computePersonalRecap } from "../../recap/personalRecap.ts";
import type { PersonalRecap } from "../../recap/personalRecap.ts";
import type { RecapSummary, VisitIndex } from "../../recap/types.ts";

type RecapDataState = {
  summary: RecapSummary | null;
  personal: PersonalRecap | null;
  loading: boolean;
  personalLoading: boolean;
  error: string | null;
};

export function useRecapData(
  visitedPostIds: ReadonlySet<string>,
  followedArtistCount: number,
): RecapDataState {
  const [summary, setSummary] = useState<RecapSummary | null>(null);
  const [visitIndex, setVisitIndex] = useState<VisitIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [personalLoading, setPersonalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/recap-2026/summary.json", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`결산 데이터를 불러오지 못했어요. (${res.status})`);
        return res.json() as Promise<RecapSummary>;
      })
      .then((data) => {
        setSummary(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "결산 데이터를 불러오지 못했어요.");
        setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const hasVisits = visitedPostIds.size > 0;
  useEffect(() => {
    if (!hasVisits || visitIndex !== null) return;
    const controller = new AbortController();
    setPersonalLoading(true);
    fetch("/recap-2026/visit-index.json", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("방문 기록 인덱스를 불러오지 못했어요.");
        return res.json() as Promise<VisitIndex>;
      })
      .then((data) => {
        setVisitIndex(data);
        setPersonalLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setPersonalLoading(false);
      });
    return () => controller.abort();
  }, [hasVisits, visitIndex]);

  const personal = useMemo(() => {
    if (!hasVisits || !visitIndex) return null;
    return computePersonalRecap(visitedPostIds, followedArtistCount, visitIndex);
  }, [hasVisits, visitIndex, visitedPostIds, followedArtistCount]);

  return { summary, personal, loading, personalLoading, error };
}
