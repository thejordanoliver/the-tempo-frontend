import { getTeamHref, getTeamSport } from "utils/navigation/teamNavigation";
import { Colors, globalStyles } from "constants/styles";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useMemo } from "react";
import { StandingsSkeleton } from "@/components/Skeletons/StandingsSkeleton";
import Dropdown from "components/Dropdown";
import {
  StandingConference,
  StandingTeam,
} from "@/hooks/BasketballHooks/useConferenceStandings";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { usePreferences } from "contexts/PreferencesContext";
import type { Season } from "hooks/LeagueHooks/useLeagueStandings";
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StandingsStyles } from "styles/LeagueStyles/StandingsStyles";
import { getFootballSeason, getMCBBSeason } from "utils/common/dateUtils";

type Props = {
  league: "cfb" | "mcbb" | "wcbb" | "cb" | "sb" | "mch" | "wch" | "wcvb" | "mcvb";
  selectedConference?: string | number;
  conferences: StandingConference[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void | Promise<void>;
  onlyTeamConference?: boolean;
  seasonPicker?: {
    availableSeasons: Season[];
    selectedSeason?: string | number | null;
    onSelect: (season: string) => void;
  };
};

type ConferenceTeam = StandingTeam;
type ConferenceStanding = StandingConference;
const SEASON_DROPDOWN_WIDTH = 120;

function getSeasonOptions(league: Props["league"], availableSeasons: Season[]) {
  if (availableSeasons.length > 0) {
    return availableSeasons
      .filter((season) =>
        season.types.some(
          (type) => String(type.id) === "2" && type.hasStandings,
        ),
      )
      .map((season) => ({
        label: season.displayName,
        value: String(season.year),
      }));
  }

  const isFootball = league === "cfb";
  if (!isFootball && league !== "mcbb" && league !== "wcbb") return [];

  // Older API responses omit the available seasons but accept a season query.
  const firstYear = isFootball ? 2002 : 2003;
  const currentYear = isFootball
    ? getFootballSeason(undefined, league)
    : getMCBBSeason();
  return Array.from({ length: currentYear - firstYear + 1 }, (_, index) => {
    const year = currentYear - index;
    const value = String(year);
    return {
      label: isFootball ? value : `${year - 1}-${value.slice(-2)}`,
      value,
    };
  });
}

function getStandingRankValue(rank: ConferenceTeam["rank"]) {
  const value = Number(rank);
  return Number.isFinite(value) && value > 0 ? value : 999;
}

function getRecordWinPercentage(record?: string | null) {
  const match =
    typeof record === "string" &&
    /^(\d+)-(\d+)(?:-(\d+))?$/.exec(record.trim());
  if (!match) return -1;

  const [, wins, losses, ties = "0"] = match;
  const games = Number(wins) + Number(losses) + Number(ties);
  return games > 0 ? (Number(wins) + Number(ties) / 2) / games : -1;
}

function getStreakText(streak: ConferenceTeam["streak"]) {
  if (streak === null || streak === undefined || streak === "-") {
    return "-";
  }

  const streakValue = Number(streak);

  if (!Number.isNaN(streakValue)) {
    if (streakValue > 0) return `W${streakValue}`;
    if (streakValue < 0) return `L${Math.abs(streakValue)}`;
    return "-";
  }

  return String(streak);
}

export const ConferenceStandingsList = ({
  league,
  conferences,
  loading,
  refreshing,
  error,
  onRefresh,
  seasonPicker,
}: Props) => {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const navigationContentStyle = useNavigationBarContentStyle();
  const styles = StandingsStyles(isDark);
  const global = useMemo(() => globalStyles(isDark), [isDark]);
  const router = useScopedRouter();
  const { isFavorite } = useFavoriteTeamsContext();
  const isCollegeFootball = league === "cfb";

  const renderLeftItem = ({
    item,
    index,
    isLastRow,
  }: {
    item: ConferenceTeam;
    index: number;
    isLastRow: boolean;
  }) => {
    const teamId = item.id;
    const team = item;
    const logo = isDark ? team?.logoDark || team?.logo : team?.logo;

    const teamCode = item.code || "-";
    const favorited = teamId ? isFavorite(league, String(teamId)) : false;

    const handleTeamPress = () => {
      if (!teamId) return;
      const sport = getTeamSport(league);
      if (sport) router.push(getTeamHref(sport, teamId, league));
    };

    return (
      <View
        style={[
          styles.row,
          !isLastRow && {
            borderBottomWidth: 1,
            borderBottomColor: isDark ? Colors.darkGray : Colors.lightGray,
          },
          favorited && {
            backgroundColor: isDark
              ? Colors.dark.transparentGold
              : Colors.light.transparentGold,
          },
        ]}
      >
        <View style={styles.rankContainer}>
          <Text style={styles.rankText}>
            {isCollegeFootball ? index + 1 : (item.rank ?? "-")}
          </Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={handleTeamPress}
          style={styles.teamInfo}
        >
          {logo && <Image source={{ uri: logo }} style={styles.logo} />}

          <Text style={styles.collegeTeamName}>{teamCode}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderRightItem = ({
    item,
    isLastRow,
    showDivision,
  }: {
    item: ConferenceTeam;
    isLastRow: boolean;
    showDivision: boolean;
  }) => {
    const teamId = item.id;

    const favorited = teamId ? isFavorite(league, String(teamId)) : false;
    const streakText = getStreakText(item.streak);

    const streakColor = streakText.startsWith("W")
      ? isDark
        ? Colors.dark.leafGreen
        : Colors.light.green
      : streakText.startsWith("L")
        ? isDark
          ? Colors.dark.lightRed
          : Colors.light.red
        : isDark
          ? Colors.white
          : Colors.black;

    return (
      <View
        style={[
          styles.row,
          !isLastRow && {
            borderBottomWidth: 1,
            borderBottomColor: isDark ? Colors.darkGray : Colors.lightGray,
          },
          favorited && {
            backgroundColor: isDark
              ? Colors.dark.transparentGold
              : Colors.light.transparentGold,
          },
        ]}
      >
        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.overall ?? "-"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.confOverall ?? "-"}</Text>
        </View>

        {showDivision && (
          <View style={styles.statCell}>
            <Text style={styles.statText}>{item.divisionOverall ?? "-"}</Text>
          </View>
        )}

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.homeOverall ?? "-"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.awayOverall ?? "-"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.gamesBehind ?? "-"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={[styles.statText, { color: streakColor }]}>
            {streakText}
          </Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.vsAPTop25 ?? "-"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.pointsFor ?? "-"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.pointsAgainst ?? "-"}</Text>
        </View>
      </View>
    );
  };

  const renderHeader = () => (
    <View style={styles.statsHeaderRow}>
      <View style={styles.rankContainer}>
        <Text style={styles.rankText}>#</Text>
      </View>

      <View>
        <Text style={styles.teamHeaderText}>Team</Text>
      </View>
    </View>
  );

  const renderStatsHeader = (showDivision: boolean) => (
    <View style={styles.statsHeaderRow}>
      {[
        "Overall",
        "Conference",
        ...(showDivision ? ["Division"] : []),
        "Home",
        "Away",
        "GB",
        "Streak",
        "vs Top 25",
        "Pts For",
        "Pts Against",
      ].map((label) => (
        <View key={label} style={styles.statCell}>
          <Text style={styles.statText}>{label}</Text>
        </View>
      ))}
    </View>
  );

  function ConferenceSection({
    conference,
    isLast,
  }: {
    conference: ConferenceStanding;
    isLast: boolean;
  }) {
    const validDivisions = (conference.divisions ?? []).filter(
      (division) => Array.isArray(division.teams) && division.teams.length > 0,
    );

    const hasDivisions =
      validDivisions.length > 1 ||
      validDivisions.some((division) => division.name !== "Overall");

    return (
      <View style={[styles.wrapper, { marginBottom: isLast ? 0 : 12 }]}>
        <View style={styles.header}>
          <Text style={styles.heading}>
            {conference.shortName || conference.name}
          </Text>
        </View>

        {validDivisions.map((division) => {
          const sortedTeams = division.teams.slice().sort((a, b) => {
            const seedOrder =
              getStandingRankValue(a.rank) - getStandingRankValue(b.rank);
            if (!isCollegeFootball) return seedOrder;

            // Historical football seeds can be repeated or span several divisions.
            return (
              getRecordWinPercentage(b.confOverall) -
                getRecordWinPercentage(a.confOverall) ||
              seedOrder ||
              getRecordWinPercentage(b.divisionOverall) -
                getRecordWinPercentage(a.divisionOverall)
            );
          });

          return (
            <View key={`${conference.id}-${division.name}`}>
              {hasDivisions && (
                <Text style={styles.collegeDivisionHeader}>
                  {division.name}
                </Text>
              )}

              <View style={{ flexDirection: "row" }}>
                <FlatList
                  data={sortedTeams}
                  keyExtractor={(item) => String(item.id)}
                  renderItem={({ item, index }) =>
                    renderLeftItem({
                      item,
                      index,
                      isLastRow: index === sortedTeams.length - 1,
                    })
                  }
                  scrollEnabled={false}
                  ListHeaderComponent={renderHeader}
                  stickyHeaderIndices={[0]}
                />

                <ScrollView
                  horizontal
                  style={{ width: 280 }}
                  showsHorizontalScrollIndicator={false}
                >
                  <FlatList
                    data={sortedTeams}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item, index }) =>
                      renderRightItem({
                        item,
                        showDivision: hasDivisions,
                        isLastRow: index === sortedTeams.length - 1,
                      })
                    }
                    scrollEnabled={false}
                    ListHeaderComponent={renderStatsHeader(hasDivisions)}
                    stickyHeaderIndices={[0]}
                  />
                </ScrollView>
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  const seasonOptions = seasonPicker
    ? getSeasonOptions(league, seasonPicker.availableSeasons)
    : [];
  const showSeasonPicker = seasonPicker && seasonOptions.length > 0;

  if (loading) {
    return (
      <StandingsSkeleton
        variant="conference"
        dropdownWidth={showSeasonPicker ? SEASON_DROPDOWN_WIDTH : undefined}
      />
    );
  }

  const selectedYear =
    seasonPicker?.selectedSeason?.toString() ?? seasonOptions[0]?.value;
  if (
    showSeasonPicker &&
    selectedYear &&
    !seasonOptions.some((option) => option.value === selectedYear)
  ) {
    seasonOptions.unshift({ label: selectedYear, value: selectedYear });
  }

  const hasStandings = conferences.some((conference) =>
    conference.divisions.some((division) => division.teams?.length > 0),
  );
  const status = error
    ? "Couldn’t load standings"
    : hasStandings
      ? null
      : "No standings found";

  return (
    <ScrollView
      alwaysBounceVertical
      contentContainerStyle={navigationContentStyle(
        status && !showSeasonPicker
          ? global.emptyContainer
          : styles.contentContainer,
      )}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {showSeasonPicker && (
        <View style={styles.dropdownRow}>
          <Dropdown
            options={seasonOptions}
            selectedValue={selectedYear}
            onSelect={seasonPicker.onSelect}
            accessibilityLabel="Select standings season"
            isDark={isDark}
            width={SEASON_DROPDOWN_WIDTH}
            scrollToSelected
            overlay
          />
        </View>
      )}
      {status ? (
        <View style={showSeasonPicker && global.emptyContainer}>
          <Text style={error ? global.errorText : global.emptyText}>
            {status}
          </Text>
        </View>
      ) : (
        conferences.map((conference, index) => (
          <ConferenceSection
            key={conference.id}
            conference={conference}
            isLast={index === conferences.length - 1}
          />
        ))
      )}
    </ScrollView>
  );
};
