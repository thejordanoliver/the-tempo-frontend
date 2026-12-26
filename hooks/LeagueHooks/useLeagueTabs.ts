import { useCallback, useEffect, useMemo, useState } from "react";
import { LEAGUE_TABS, TEAM_TABS } from "utils/navigation/tabs";

const FALLBACK_LEAGUE_TABS = ["scores", "news", "standings", "forum"] as const;
const FALLBACK_TEAM_TABS = [
  "schedule",
  "news",
  "roster",
  "stats",
  "standings",
  "forum",
] as const;

export function useLeagueTabs(league: string) {
  const normalizedLeague = league.trim().toLowerCase();

  const tabs = useMemo<readonly string[]>(() => {
    return [
      ...(LEAGUE_TABS[normalizedLeague as keyof typeof LEAGUE_TABS] ??
        FALLBACK_LEAGUE_TABS),
      "tickets",
    ];
  }, [normalizedLeague]);

  const [selectedTab, setSelectedTab] = useState<string>(tabs[0]);
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<string>>(
    () => new Set([tabs[0]]),
  );

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setSelectedTab(tabs[0]);
      setVisitedTabs(new Set([tabs[0]]));
    });

    return () => {
      cancelled = true;
    };
  }, [tabs]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setVisitedTabs((current) => {
        if (current.has(selectedTab)) return current;
        const next = new Set(current);
        next.add(selectedTab);
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [selectedTab]);

  const hasVisitedTab = useCallback(
    (tab: string) => visitedTabs.has(tab),
    [visitedTabs],
  );

  return {
    tabs,
    selectedTab,
    setSelectedTab,
    visitedTabs,
    hasVisitedTab,
  };
}

export function useTeamTabs(team: string) {
  const normalizedTeam = team.trim().toLowerCase();

  const tabs = useMemo<readonly string[]>(() => {
    return (
      TEAM_TABS[normalizedTeam as keyof typeof TEAM_TABS] ?? FALLBACK_TEAM_TABS
    );
  }, [normalizedTeam]);

  const [selectedTab, setSelectedTab] = useState<string>(tabs[0]);
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<string>>(
    () => new Set([tabs[0]]),
  );

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      setSelectedTab(tabs[0]);
      setVisitedTabs(new Set([tabs[0]]));
    });

    return () => {
      cancelled = true;
    };
  }, [tabs]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setVisitedTabs((current) => {
        if (current.has(selectedTab)) return current;
        const next = new Set(current);
        next.add(selectedTab);
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [selectedTab]);

  const hasVisitedTab = useCallback(
    (tab: string) => visitedTabs.has(tab),
    [visitedTabs],
  );

  return {
    tabs,
    selectedTab,
    setSelectedTab,
    visitedTabs,
    hasVisitedTab,
  };
}
