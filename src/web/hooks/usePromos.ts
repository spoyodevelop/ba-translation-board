import { useEffect, useState } from "react";
import type { Promo } from "../../promo/types.ts";

type Loaded = { state: "loading" | "error" | "ready"; promos: Promo[] };

// enabled가 false면 요청하지 않고 빈 목록으로 둔다.
export function usePromos(enabled: boolean): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading", promos: [] });
  useEffect(() => {
    setLoaded({ state: "loading", promos: [] });
    if (!enabled) return;
    let active = true;
    async function load() {
      let next: Loaded = { state: "error", promos: [] };
      try {
        const response = await fetch("/api/promos");
        if (response.ok) next = { state: "ready", promos: await response.json() };
      } catch {
        /* 연결 오류도 error 상태로 보여 준다. */
      }
      if (active) setLoaded(next);
    }
    void load();
    return () => {
      active = false;
    };
  }, [enabled]);
  return loaded;
}
