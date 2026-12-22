import { isAxiosError } from "axios";
import { useCallback, useEffect, useState } from "react";
import { apiClient } from "utils/apiClient";

type TeamStat = {
  name?: string;
  displayName?: string;
  shortDisplayName?: string;
  abbreviation?: string;
  displayValue?: string;
  value?: string | number | null;
};

type TeamStatsResponse = {
  team?: { recordSummary?: string; standingSummary?: string };
  season?: { displayName?: string; name?: string; year?: number | string };
  stats?: Record<string, { name?: string; stats?: TeamStat[] }>;
};

type HockeyTeamStatSection = {
  key: string;
  title: string;
  rows: { key: string; label: string; value: string }[];
};

type StatsResult = {
  teamId: number;
  revision: number;
  sections: HockeyTeamStatSection[];
  error: boolean;
};

function getStatSections(
  data: TeamStatsResponse | null,
): HockeyTeamStatSection[] {
  const sections = Object.entries(data?.stats ?? {}).flatMap(([key, group]) => {
    if (!Array.isArray(group?.stats)) return [];

    const rows = group.stats.flatMap((stat) => {
      const label =
        stat.displayName?.trim() ||
        stat.shortDisplayName?.trim() ||
        stat.abbreviation?.trim();
      const value =
        stat.displayValue?.trim() || String(stat.value ?? "").trim();
      return label && value ? [{ key: stat.name || label, label, value }] : [];
    });

    return rows.length
      ? [{ key, title: group.name?.trim() || "Team Stats", rows }]
      : [];
  });

  if (!sections.length) return [];

  const summary = [
    { label: "Record", value: data?.team?.recordSummary?.trim() },
    { label: "Standing", value: data?.team?.standingSummary?.trim() },
    {
      label: "Season",
      value:
        data?.season?.displayName?.trim() ||
        data?.season?.name?.trim() ||
        String(data?.season?.year ?? ""),
    },
  ].flatMap(({ label, value }) =>
    value ? [{ key: label, label, value }] : [],
  );

  return summary.length
    ? [{ key: "summary", title: "Team Summary", rows: summary }, ...sections]
    : sections;
}

export function useHockeyTeamStats(teamId: number, enabled: boolean) {
  const canLoad = enabled && Number.isSafeInteger(teamId) && teamId > 0;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<StatsResult | null>(null);

  useEffect(() => {
    if (!canLoad) return;

    const controller = new AbortController();
    const loadStats = async () => {
      try {
        const { data } = await apiClient.get<TeamStatsResponse | null>(
          `/api/team/stats/nhl/${teamId}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setResult({
            teamId,
            revision,
            sections: getStatSections(data),
            error: false,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        const unavailable =
          isAxiosError(error) && error.response?.status === 404;
        setResult((previous) => ({
          teamId,
          revision,
          sections:
            !unavailable && previous?.teamId === teamId
              ? previous.sections
              : [],
          error: !unavailable,
        }));
      }
    };

    void loadStats();
    return () => controller.abort();
  }, [canLoad, revision, teamId]);

  const current = canLoad && result?.teamId === teamId ? result : null;
  const pending = canLoad && current?.revision !== revision;
  const sections = current?.sections ?? [];
  const refresh = useCallback(
    () => setRevision((previous) => previous + 1),
    [],
  );

  return {
    sections,
    loading: pending && !sections.length,
    refreshing: pending && sections.length > 0,
    error: !pending && current?.error === true,
    refresh,
  };
}
