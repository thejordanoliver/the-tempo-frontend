import HeadingTwo from "components/Headings/HeadingTwo";
import ListStatus from "components/ListStatus";
import SkeletonBlock from "components/Skeletons/primitives/SkeletonBlock";
import { getCFBTeam, getCFBTeamLogo } from "constants/teamsCFB";
import { getNFLTeam, getNFLTeamLogo } from "constants/teamsNFL";
import {
  type FootballMatchupGameType,
  useFootballMatchupHistory,
} from "hooks/FootballHooks/useFootballMatchupHistory";
import { FlatList, View } from "react-native";
import { MatchupHistoryStyles } from "styles/GameDetailStyles/MatchupHistoryStyles";
import MatchupHistoryGame from "./MatchupHistoryGame";
import MatchupHistorySeriesRecord from "./MatchupHistorySeriesRecord";

type Props = {
  teamId: string | number;
  opponentId: string | number;
  teamName?: string;
  opponentName?: string;
  league: string;
  isDark: boolean;
  season?: number;
  type?: FootballMatchupGameType;
  limit?: number;
};

export default function MatchupHistory({
  teamId,
  opponentId,
  teamName,
  opponentName,
  league,
  isDark,
  season,
  type,
  limit = 5,
}: Props) {
  const styles = MatchupHistoryStyles(isDark);
  const historyLeague = league === "nfl" || league === "cfb" ? league : null;
  const {
    games,
    seriesRecord,
    teamInfo,
    opponentInfo,
    loading,
    refreshing,
    error,
  } = useFootballMatchupHistory({
    league: historyLeague,
    teamId,
    opponentId,
    season,
    type,
    limit,
  });

  if (!historyLeague) return null;

  const getTeam = historyLeague === "cfb" ? getCFBTeam : getNFLTeam;
  const getTeamLogo = historyLeague === "cfb" ? getCFBTeamLogo : getNFLTeamLogo;
  const getTeamCode = (
    id: string | number | null,
    code: string | null | undefined,
  ) => code?.trim() || (id === null ? null : (getTeam(id)?.code ?? null));

  const emptyState =
    loading || refreshing ? (
      <View
        accessible
        accessibilityLabel="Loading matchup history"
        accessibilityState={{ busy: true }}
        style={styles.skeleton}
      >
        <SkeletonBlock width={120} height={16} />
        <SkeletonBlock width="75%" />
        <SkeletonBlock width="65%" />
      </View>
    ) : (
      <ListStatus
        isDark={isDark}
        title={error ?? "No games found for this matchup."}
        variant={error ? "error" : "empty"}
        style={styles.status}
      />
    );

  return (
    <View>
      <HeadingTwo isDark={isDark}>Matchup History</HeadingTwo>

      <FlatList
        data={games}
        keyExtractor={(game) => game.game_id}
        renderItem={({ item }) => (
          <MatchupHistoryGame
            game={{
              ...item,
              away: {
                ...item.away,
                code: getTeamCode(item.away.id, item.away.code),
              },
              home: {
                ...item.home,
                code: getTeamCode(item.home.id, item.home.code),
              },
            }}
            awayLogo={getTeamLogo(item.away.id ?? undefined, isDark)}
            homeLogo={getTeamLogo(item.home.id ?? undefined, isDark)}
            isDark={isDark}
          />
        )}
        scrollEnabled={false}
        contentContainerStyle={styles.wrapper}
        ListHeaderComponent={
          seriesRecord ? (
            <MatchupHistorySeriesRecord
              record={seriesRecord}
              homeTeam={{
                logo: getTeamLogo(teamInfo?.id ?? teamId, isDark),
                name:
                  teamInfo?.fullName || teamInfo?.name || teamName || "Team",
                code: getTeamCode(teamInfo?.id ?? teamId, teamInfo?.code),
              }}
              awayTeam={{
                logo: getTeamLogo(opponentInfo?.id ?? opponentId, isDark),
                name:
                  opponentInfo?.fullName ||
                  opponentInfo?.name ||
                  opponentName ||
                  "Opponent",
                code: getTeamCode(
                  opponentInfo?.id ?? opponentId,
                  opponentInfo?.code,
                ),
              }}
              isDark={isDark}
            />
          ) : undefined
        }
        ListEmptyComponent={emptyState}
      />
    </View>
  );
}
