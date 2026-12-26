import Dropdown from "@/components/Dropdown";
import HeadingTwo from "@/components/Headings/HeadingTwo";
import { StandingsSkeleton } from "@/components/Skeletons/StandingsSkeleton";
import type {
  CollegePollType,
  CollegeTeamRank,
  League,
} from "@/types/rankings";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Fonts, globalStyles } from "constants/styles";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { usePreferences } from "contexts/PreferencesContext";
import { useRankings } from "hooks/LeagueHooks/useRankings";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useMemo, useState } from "react";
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
import { getTeamHref, getTeamSport } from "utils/navigation/teamNavigation";
import { getDefaultCollegePollType } from "utils/standings/collegeRankings";
import { isVolleyballLeague } from "utils/volleyball";

type Props = {
  league: League;
};

const POLL_OPTIONS: {
  label: string;
  value: CollegePollType;
  league?: League;
}[] = [
  { label: "AP Poll", value: "ap" },
  { label: "Coaches Poll", value: "coaches" },
  { label: "CFP Rankings", value: "cfp", league: "cfb" },
  { label: "FCS Coaches Poll", value: "fcs", league: "cfb" },
];

const POLL_TITLES: Record<CollegePollType, string> = {
  ap: "AP Poll",
  coaches: "Coaches Poll",
  cfp: "CFP Rankings",
  fcs: "FCS Coaches Poll",
  uscho: "USCHO Poll",
  d1baseball: "D1 Baseball Poll",
  d1softball: "D1 Softball Poll",
  tournament: "Tournament Seedings",
};

export default function Rankings({ league }: Props) {
  const { rankings, loading, refreshing, error, refresh } = useRankings(league);

  const { resolvedColorScheme } = usePreferences();
  const { isFavorite } = useFavoriteTeamsContext();

  const isDark = resolvedColorScheme === "dark";
  const global = useMemo(() => globalStyles(isDark), [isDark]);
  const navigationContentStyle = useNavigationBarContentStyle();
  const styles = StandingsStyles(isDark);
  const router = useScopedRouter();

  const [selectedPollMode, setPollMode] = useState<CollegePollType | null>(
    null,
  );
  const isHockey = league === "mch" || league === "wch";
  const isVolleyball = isVolleyballLeague(league);
  const baseballPollType =
    league === "cb" ? "d1baseball" : league === "sb" ? "d1softball" : null;

  const volleyballPollOptions: { label: string; value: CollegePollType }[] =
    rankings.length
      ? rankings.map((poll) => ({
          label: poll.type === "coaches" ? "AVCA Poll" : POLL_TITLES[poll.type],
          value: poll.type,
        }))
      : [{ label: "AVCA Poll", value: "coaches" }];

  const pollOptions: { label: string; value: CollegePollType }[] =
    baseballPollType
      ? [{ label: POLL_TITLES[baseballPollType], value: baseballPollType }]
      : isVolleyball
        ? volleyballPollOptions
        : POLL_OPTIONS.filter(
            (option) => !option.league || option.league === league,
          );
  if (
    league === "cb" ||
    (league === "sb" && rankings.some((poll) => poll.type === "tournament"))
  ) {
    pollOptions.push({
      label:
        league === "cb"
          ? "Baseball Tournament Seedings"
          : "Softball Tournament Seedings",
      value: "tournament",
    });
  }

  const pollMode = isHockey
    ? "uscho"
    : selectedPollMode &&
        pollOptions.some((option) => option.value === selectedPollMode)
      ? selectedPollMode
      : (baseballPollType ??
          (isVolleyball
            ? volleyballPollOptions[0].value
            : getDefaultCollegePollType(rankings)));

  if (loading) {
    return <StandingsSkeleton variant="rankings" />;
  }

  if (error) {
    return (
      <ScrollView
        alwaysBounceVertical
        contentContainerStyle={navigationContentStyle(global.emptyContainer)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Text style={global.errorText}>Couldn’t load standings</Text>
      </ScrollView>
    );
  }

  const selectedPoll = rankings.find((poll) => poll.type === pollMode);

  const filteredRankings = selectedPoll?.ranks ?? [];
  const droppedOutTeams = selectedPoll?.droppedOut ?? [];
  const pollTitle =
    (baseballPollType && selectedPoll?.name) ||
    selectedPoll?.shortName ||
    pollOptions.find((option) => option.value === pollMode)?.label ||
    POLL_TITLES[pollMode];

  const renderLeftItem = ({
    item,
    index,
  }: {
    item: CollegeTeamRank;
    index: number;
  }) => {
    const isLastRow = index === filteredRankings.length - 1;
    const team = item.team;
    const teamId = team?.id ?? 0;
    const teamLogo = isDark ? team?.logoDark || team?.logo : team?.logo;
    const teamCode = team?.code || (baseballPollType && team?.name) || "N/A";

    const trendNum = Number(item.trend);
    const hasTrend = Number.isFinite(trendNum) && trendNum !== 0;
    const isUp = trendNum > 0;

    const favorited = team?.id != null ? isFavorite(league, team.id) : false;

    const trendColor = isUp
      ? isDark
        ? Colors.dark.leafGreen
        : Colors.light.green
      : isDark
        ? Colors.dark.lightRed
        : Colors.light.red;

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
              ? Colors.dark.itemBackground
              : Colors.light.itemBackground,
          },
        ]}
      >
        <View style={styles.rankContainer}>
          <Text style={styles.rankText}>
            {baseballPollType && !item.current ? "-" : item.current}
          </Text>
        </View>

        <View style={styles.teamInfo}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: !teamId }}
            disabled={!teamId}
            onPress={() => {
              if (!teamId) return;

              const sport = getTeamSport(league);
              if (sport) router.push(getTeamHref(sport, teamId, league));
            }}
            style={styles.teamInfoWrapper}
          >
            {teamLogo && (
              <Image source={{ uri: teamLogo }} style={styles.logo} />
            )}

            <Text style={styles.collegeTeamName} numberOfLines={1}>
              {teamCode}
            </Text>
          </TouchableOpacity>

          {hasTrend && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Ionicons
                name={isUp ? "arrow-up" : "arrow-down"}
                size={10}
                color={trendColor}
                style={{ marginRight: 2 }}
              />

              <Text
                style={[
                  styles.collegeTeamTrend,
                  {
                    color: trendColor,
                  },
                ]}
              >
                {Math.abs(trendNum)}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderRightItem = ({
    item,
    index,
  }: {
    item: CollegeTeamRank;
    index: number;
  }) => {
    const isLastRow = index === filteredRankings.length - 1;
    const team = item.team;
    const favorited = team?.id != null ? isFavorite(league, team.id) : false;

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
              ? Colors.dark.itemBackground
              : Colors.light.itemBackground,
          },
        ]}
      >
        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.recordSummary || "N/A"}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.points ?? 0}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>{item.firstPlaceVotes ?? 0}</Text>
        </View>

        <View style={styles.statCell}>
          <Text style={styles.statText}>
            {item.team?.conference?.shortName ||
              item.team?.groups?.shortName ||
              item.team?.groups?.parent?.shortName ||
              "N/A"}
          </Text>
        </View>
      </View>
    );
  };

  const renderHeader = () => (
    <View style={styles.statsHeaderRow}>
      <View style={styles.rankContainer}>
        <Text style={styles.rankText}>#</Text>
      </View>

      <Text style={styles.teamHeaderText}>Team</Text>
    </View>
  );

  const renderStatsHeader = () => (
    <View
      style={[
        styles.row,
        {
          flexDirection: "row",
          borderBottomWidth: 1,
          borderBottomColor: isDark ? Colors.darkGray : Colors.lightGray,
        },
      ]}
    >
      {["Record", "Points", "1st Votes", "Conference"].map((label) => (
        <View key={label} style={styles.statCell}>
          <Text
            style={[
              styles.statText,
              {
                fontFamily: Fonts.SEMIBOLD,
                color: isDark ? Colors.white : Colors.black,
              },
            ]}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderDroppedOut = () => {
    if (!droppedOutTeams.length) {
      return null;
    }

    return (
      <View style={styles.droppedoutContainer}>
        <HeadingTwo isDark={isDark}>Dropped From Rankings</HeadingTwo>

        <View style={styles.droppedoutWrapper}>
          {droppedOutTeams.map((item, index) => {
            const team = item.team;
            const teamName = team?.shortName || team?.name || "N/A";
            const logo = isDark ? team?.logoDark || team?.logo : team?.logo;

            return (
              <View
                key={team?.id ?? `dropped-${index}`}
                style={styles.droppedoutRow}
              >
                {logo && (
                  <Image source={{ uri: logo }} style={styles.droppedoutLogo} />
                )}

                <Text style={styles.droppedoutName}>
                  {teamName} ({item.previous})
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const Section = ({
    title,
    data,
  }: {
    title: string;
    data: CollegeTeamRank[];
  }) => {
    return (
      <View style={styles.wrapper}>
        <View style={styles.header}>
          <Text style={styles.heading}>{title}</Text>
        </View>

        {data.length === 0 ? (
          <View style={global.emptyContainer}>
            <Text style={global.emptyText}>
              Rankings are not currently available.
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: "row" }}>
            <FlatList
              data={data}
              keyExtractor={(item, index) =>
                item.team?.id
                  ? String(item.team.id)
                  : `left-${index}-${item.date}`
              }
              renderItem={renderLeftItem}
              scrollEnabled={false}
              ListHeaderComponent={renderHeader}
              stickyHeaderIndices={[0]}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ width: 220 }}
            >
              <FlatList
                data={data}
                keyExtractor={(item, index) =>
                  item.team?.id
                    ? String(item.team.id)
                    : `right-${index}-${item.date}`
                }
                renderItem={renderRightItem}
                scrollEnabled={false}
                ListHeaderComponent={renderStatsHeader}
                stickyHeaderIndices={[0]}
              />
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  return (
    <ScrollView
      alwaysBounceVertical
      contentContainerStyle={navigationContentStyle(styles.contentContainer)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} />
      }
    >
      {!isHockey && (
        <View style={styles.dropdownRow}>
          <Dropdown
            options={pollOptions}
            selectedValue={pollMode}
            onSelect={(value) => setPollMode(value as CollegePollType)}
            accessibilityLabel="Select rankings poll"
            isDark={isDark}
            labelLines={2}
            overlay
          />
        </View>
      )}

      {Section({ title: pollTitle, data: filteredRankings })}

      {renderDroppedOut()}
    </ScrollView>
  );
}
