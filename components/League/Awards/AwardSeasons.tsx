import Dropdown from "components/Dropdown";
import PillTabs from "components/TabBars/PillTabs";
import { usePreferences } from "contexts/PreferencesContext";
import { useAwardSchools } from "hooks/LeagueHooks/useAwardSchools";
import { useAwardSeasons } from "hooks/LeagueHooks/useAwardSeasons";
import { useChampions } from "hooks/LeagueHooks/useChampions";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { AwardTableStyles } from "styles/LeagueStyles/AwardTableSyles";
import { AWARD_CONFIG, type AwardCategory } from "types/types";
import AwardArchive from "./AwardArchive";
import {
  awardWinnerEntry,
  championEntry,
  getAwardSchoolLogo,
  rankAwardSchools,
} from "../../../utils/awardEntries";
import TopThreeTeams from "./TopThreeTeams";

type ViewMode = "players" | "champions" | "teams";
type Category = Exclude<AwardCategory, "all">;

const VIEW_TABS = [
  { label: "Players", value: "players" },
  { label: "Championships", value: "champions" },
  { label: "Teams", value: "teams" },
] as const;

const LEAGUE_CHAMPIONS_TITLE: Partial<Record<string, string>> = {
  cfb: "College Football Champions",
  wnba: "WNBA Champions",
  mcbb: "Men’s College Basketball Champions",
  wcbb: "Women’s College Basketball Champions",
  nba: "NBA Champions",
  nfl: "Super Bowl Champions",
  mlb: "World Series Champions",
  nhl: "Stanley Cup Champions",
  mch: "Men’s College Hockey National Champions",
  wch: "Women’s College Hockey National Champions",
};

export default function AwardSeasons({ league }: { league: string }) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = AwardTableStyles(isDark);
  const [refreshing, setRefreshing] = useState(false);
  const awards = AWARD_CONFIG[league] ?? [];
  const [selectedAwardValue, setSelectedAward] = useState<Category>();
  const selectedAward =
    awards.find(({ value }) => value === selectedAwardValue) ?? awards[0];
  const championshipsOnly = league === "mch" || league === "wch";
  const schoolLeague =
    league === "cfb" || league === "mcbb" || league === "wcbb"
      ? league
      : undefined;
  const [selectedView, setView] = useState<ViewMode>("players");
  const view = championshipsOnly
    ? "champions"
    : selectedView === "teams" && !schoolLeague
      ? "players"
      : selectedView;

  const playerAwards = useAwardSeasons({ league, enabled: !championshipsOnly });
  const schoolAwards = useAwardSchools({
    league: schoolLeague,
    category: selectedAward?.value,
    enabled: Boolean(schoolLeague && view === "teams"),
  });
  const championships = useChampions({
    league,
    enabled: view === "champions",
  });

  const rankedSchools = useMemo(
    () => rankAwardSchools(schoolAwards.data),
    [schoolAwards.data],
  );
  const current =
    view === "champions"
      ? championships
      : view === "teams"
        ? schoolAwards
        : playerAwards;

  const schoolLeaders =
    view === "teams" && !schoolAwards.loading && !schoolAwards.error
      ? rankedSchools.slice(0, 3).map(({ team, totalAwards }) => ({
          id: team.id,
          name: team.name || team.shortName || "Unknown team",
          code: team.code,
          logo: isDark ? team.logoDark || team.logo : team.logo,
          value: totalAwards,
        }))
      : [];

  const championshipLeaders =
    view === "champions" && !championships.loading
      ? championships.topChampions.map(({ team, totalChampionships }) => ({
          id: team.id,
          name: team.name,
          code: team.code,
          logo: isDark ? team.logoDark || team.logo : team.logo,
          value: totalChampionships,
        }))
      : [];

  const controls = (
    <>
      {!championshipsOnly ? (
        <View style={styles.controls}>
          <PillTabs<ViewMode>
            tabs={schoolLeague ? VIEW_TABS : VIEW_TABS.slice(0, 2)}
            selectedValue={view}
            onChange={setView}
            containerStyle={styles.viewTabs}
            tabStyle={styles.tab}
          />
          {view !== "champions" && selectedAward ? (
            <Dropdown
              options={awards.map(({ title, value }) => ({
                label: title,
                value,
              }))}
              selectedValue={selectedAward.value}
              onSelect={(value) => setSelectedAward(value as Category)}
              accessibilityLabel="Choose award"
              triggerIcon="ribbon-outline"
              labelLines={2}
              isDark={isDark}
              style={styles.picker}
              scrollToSelected
              overlay
            />
          ) : null}
        </View>
      ) : null}
      {championshipLeaders.length > 0 ? (
        <TopThreeTeams
          teams={championshipLeaders}
          metric="championships"
          isDark={isDark}
        />
      ) : null}
      {schoolLeaders.length > 0 ? (
        <TopThreeTeams teams={schoolLeaders} metric="awards" isDark={isDark} />
      ) : null}
    </>
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await current.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const archive =
    view === "champions"
      ? {
          title: LEAGUE_CHAMPIONS_TITLE[league] ?? "Champions",
          entries: championships.seasons.map((row) =>
            championEntry(row, league, isDark),
          ),
          nameLabel: "Team",
          valueLabel: "Season",
          spotlight: "champion" as const,
          emptyMessage: "No championships recorded yet.",
        }
      : view === "teams"
        ? {
            title: "Awards by team",
            entries: rankedSchools.map(
              ({ team, totalAwards, uniquePlayers }) => ({
                key: String(team.id),
                name: team.name || team.shortName || "Unknown team",
                logo: getAwardSchoolLogo(league, team, isDark),
                value: String(totalAwards),
                valueDetail: `${uniquePlayers} ${uniquePlayers === 1 ? "player" : "players"}`,
              }),
            ),
            nameLabel: "Team",
            valueLabel: "Awards",
            emptyMessage: "No teams have recorded this award.",
          }
        : {
            title: "Winners by season",
            entries: playerAwards.data
              .filter(({ awardType }) => awardType === selectedAward?.value)
              .map(awardWinnerEntry),
            nameLabel: "Winner",
            valueLabel: "Season",
            spotlight: "winner" as const,
            emptyMessage: "No winners recorded for this award.",
          };

  return (
    <AwardArchive
      key={league}
      {...archive}
      controls={controls}
      isDark={isDark}
      loading={current.loading}
      error={current.error}
      refreshing={refreshing}
      onRefresh={handleRefresh}
      onRetry={current.refetch}
    />
  );
}
