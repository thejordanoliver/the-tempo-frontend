// ---- LastFiveGames.tsx ----

import HomeAwayTabBar, {
  HomeAwayTabValue,
} from "@/components/TabBars/HomeAwayTabBar";
import { getMCHTeamLogo } from "@/constants/teamsMCH";
import { getSOCCTeam, getSOCCTeamLogo } from "@/constants/teamsSOCC";
import { getUFLTeam, getUFLTeamLogo } from "@/constants/teamsUFL";
import { getWCBBTeam, getWCBBTeamLogo } from "@/constants/teamsWCBB";
import { getWCHTeamLogo } from "@/constants/teamsWCH";
import type { LastFiveGameResult } from "@/hooks/useLastFiveGames";
import HeadingTwo from "components/Headings/HeadingTwo";
import { getNBATeam, getNBATeamLogo, getTeamBySummerId } from "constants/teams";
import { getCBTeam, getCBTeamLogo } from "constants/teamsCB";
import { getCFBTeam, getCFBTeamLogo } from "constants/teamsCFB";
import { getMCBBTeam, getMCBBTeamLogo } from "constants/teamsMCBB";
import { getMLBTeam, getMLBTeamLogo } from "constants/teamsMLB";
import { getNFLTeam, getNFLTeamLogo } from "constants/teamsNFL";
import { getNHLTeam, getNHLTeamLogo } from "constants/teamsNHL";
import { getSBTeam, getSBTeamLogo } from "constants/teamsSB";
import { getWNBATeam, getWNBATeamLogo } from "constants/teamsWNBA";
import { useState } from "react";
import {
  FlatList,
  Image,
  type ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LastFiveGameStyles } from "styles/GameDetailStyles/LastFiveGames.styles";
import { resolveImage } from "utils/customheader/utils";

type ResolvedTeam = {
  name?: string;
  code?: string;
  abbreviation?: string;
};

type Props = {
  isDark: boolean;
  homeId: number;
  awayId: number;
  homeCode: string;
  awayCode: string;
  homeGames: LastFiveGameResult[];
  awayGames: LastFiveGameResult[];
  league: string;
  state?: string | null;
  homeLogo: ImageSourcePropType;
  awayLogo: ImageSourcePropType;
};

export default function LastFiveGames({
  isDark,
  homeId,
  awayId,
  homeCode,
  awayCode,
  homeGames,
  awayGames,
  league,
  state,
  homeLogo,
  awayLogo,
}: Props) {
  const styles = LastFiveGameStyles(isDark);

  const hasHomeGames = homeGames.length > 0;
  const hasAwayGames = awayGames.length > 0;

  const [selectedTab, setSelectedTab] = useState<HomeAwayTabValue>("away");

  const selectedGames = selectedTab === "away" ? awayGames : homeGames;

  const resolveTeam = (teamId?: number | null): ResolvedTeam | undefined => {
    if (teamId == null) {
      return undefined;
    }

    switch (league) {
      case "nba":
        return getNBATeam(teamId);

      case "summercalifornia":
      case "summervegas":
      case "summerutah":
        return getTeamBySummerId(teamId);

      case "wnba":
        return getWNBATeam(teamId);

      case "nfl":
        return getNFLTeam(teamId);

      case "ufl":
        return getUFLTeam(teamId);

      case "nhl":
        return getNHLTeam(teamId);

      case "mlb":
        return getMLBTeam(teamId);

      case "cb":
        return getCBTeam(teamId);

      case "sb":
        return getSBTeam(teamId);

      case "mcbb":
        return getMCBBTeam(teamId);

      case "wcbb":
        return getWCBBTeam(teamId);

      case "cfb":
        return getCFBTeam(teamId);

      case "soccer":
        return getSOCCTeam(teamId);

      default:
        return undefined;
    }
  };

  const resolveLogo = (teamId?: number | null) => {
    if (teamId == null) {
      return undefined;
    }

    switch (league) {
      case "nba":
      case "summercalifornia":
      case "summervegas":
      case "summerutah":
        return getNBATeamLogo(teamId, isDark, league !== "nba");

      case "wnba":
        return getWNBATeamLogo(teamId, isDark);

      case "nfl":
        return getNFLTeamLogo(teamId, isDark);

      case "ufl":
        return getUFLTeamLogo(teamId, isDark);

      case "nhl":
        return getNHLTeamLogo(teamId, isDark);

      case "mch":
        return getMCHTeamLogo(teamId, isDark);

      case "wch":
        return getWCHTeamLogo(teamId, isDark);

      case "mlb": {
        return getMLBTeamLogo(teamId, isDark);
      }

      case "cb":
        return getCBTeamLogo(teamId, isDark);

      case "sb":
        return getSBTeamLogo(teamId, isDark);

      case "mcbb":
        return getMCBBTeamLogo(teamId, isDark);

      case "wcbb":
        return getWCBBTeamLogo(teamId, isDark);

      case "cfb":
        return getCFBTeamLogo(teamId, isDark);

      case "soccer":
        return getSOCCTeamLogo(teamId, isDark);

      default:
        return undefined;
    }
  };

  const renderRow = ({
    item,
    index,
  }: {
    item: LastFiveGameResult;
    index: number;
  }) => {
    const matchupSymbol = item.isHome ? "vs" : "@";

    const selectedTeamScore = item.isHome ? item.homeScore : item.awayScore;
    const opponentScore = item.isHome ? item.awayScore : item.homeScore;

    const isTie = selectedTeamScore === opponentScore;
    const isWin = selectedTeamScore > opponentScore;

    const resultSymbol = isTie ? "T" : isWin ? "W" : "L";

    const resultColor = isTie
      ? styles.colors.tie
      : isWin
        ? styles.colors.win
        : styles.colors.loss;

    const opponent = item.opponent;
    const opponentTeam = typeof opponent === "object" ? opponent : null;
    const parsedId = Number(item.opponentId ?? opponentTeam?.id);
    const opponentId =
      Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : null;
    const opponentCode =
      resolveTeam(opponentId)?.code ??
      (typeof opponent === "string"
        ? opponent
        : (opponent?.code ?? opponent?.abbreviation ?? opponent?.name)) ??
      "TBD";
    const opponentLogo =
      resolveLogo(opponentId) ??
      resolveImage(item.opponentLogo ?? opponentTeam?.logo);

    return (
      <View
        style={[
          styles.row,
          {
            borderBottomWidth:
              index === selectedGames.length - 1 ? 0 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <Text style={[styles.cell, styles.date]}>{item.date}</Text>

        <View style={[styles.cell, styles.teamWithLogo]}>
          <Text style={styles.matchupText} numberOfLines={1}>
            {matchupSymbol} {opponentCode}
          </Text>

          {opponentLogo ? (
            <Image
              source={opponentLogo}
              style={styles.opponentLogo}
              resizeMode="contain"
            />
          ) : null}
        </View>

        <Text style={[styles.cell, { color: resultColor }]}>
          {resultSymbol} {selectedTeamScore} - {opponentScore}
        </Text>
      </View>
    );
  };

  if (!hasHomeGames && !hasAwayGames) {
    return null;
  }

  if (state === "post") {
    return null;
  }

  return (
    <View style={styles.container}>
      <HeadingTwo isDark={isDark}>Last Five Games</HeadingTwo>

      <View style={styles.wrapper}>
        <HomeAwayTabBar
          awayTeam={{
            id: awayId,
            name: awayCode || "AWAY",
            logo: awayLogo,
          }}
          homeTeam={{
            id: homeId,
            name: homeCode || "HOME",
            logo: homeLogo,
          }}
          selected={selectedTab}
          onTabPress={setSelectedTab}
          isDark={isDark}
          showAllTab={false}
        />

        <FlatList
          data={selectedGames}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={renderRow}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerRow}>
              <Text style={[styles.cell, styles.date]}>Date</Text>

              <Text style={[styles.cell, styles.teamHeader]}>Matchup</Text>

              <Text style={styles.cell}>Result</Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.empty}>No recent games</Text>
            </View>
          }
        />
      </View>
    </View>
  );
}
