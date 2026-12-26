import HeadingTwo from "components/Headings/HeadingTwo";
import PlayByPlayHeader from "components/Sports/Basketball/GameDetails/PlayByPlay/PlayByPlayHeader";
import { useScreenActivity } from "hooks/useScreenActivity";
import { useMemo } from "react";
import { Text, View, type ImageSourcePropType } from "react-native";
import { PlayByPlayStyles } from "styles/GameDetailStyles/PlayByPlayStyles";
import type { VolleyballPlay } from "types/volleyball/volleyball";
import { getVolleyballPlayEvents } from "utils/sports/volleyball/volleyballPlayByPlay";
import VolleyballCourt from "./VolleyballCourt";

type Props = {
  plays: VolleyballPlay[];
  lastPlay?: VolleyballPlay | null;
  homeId: number;
  awayId: number;
  homeLogo: ImageSourcePropType;
  awayLogo: ImageSourcePropType;
  homeCode: string;
  awayCode: string;
  homeColor: string;
  awayColor: string;
  state?: string | null;
  isDark: boolean;
};

export default function PlayByPlay({
  plays,
  lastPlay,
  homeId,
  awayId,
  homeLogo,
  awayLogo,
  homeCode,
  awayCode,
  homeColor,
  awayColor,
  state,
  isDark,
}: Props) {
  const styles = useMemo(() => PlayByPlayStyles(isDark), [isDark]);

  const { active } = useScreenActivity();
  const latest = useMemo(() => {
    const recentPlays =
      lastPlay && !plays.some((play) => play.id === lastPlay.id)
        ? [...plays.slice(-1), lastPlay]
        : plays.slice(-2);
    return getVolleyballPlayEvents(recentPlays, {
      away: awayId,
      home: homeId,
    }).at(-1);
  }, [plays, lastPlay, awayId, homeId]);

  const isLive = state === "in";
  if (!latest || !isLive) return null;

  const { period, scoringSide, play } = latest;

  const teams = {
    away: { code: awayCode, logo: awayLogo },
    home: { code: homeCode, logo: homeLogo },
  };

  const logoSide = scoringSide ?? latest.team;
  const score =
    play.awayScore != null && play.homeScore != null
      ? `${awayCode} ${play.awayScore} · ${homeCode} ${play.homeScore}`
      : null;

  return (
    <View>
      <HeadingTwo isDark={isDark}>Play By Play</HeadingTwo>
      <View style={[styles.wrapper, styles.basketballWrapper]}>
        <PlayByPlayHeader
          isDark={isDark}
          title={latest.title}
          logo={logoSide ? teams[logoSide].logo : null}
          period={period !== null ? `Set ${period}` : null}
          isLive={isLive}
          badge={score ? <Text style={styles.eyebrow}>{score}</Text> : null}
        />
        <View style={styles.detailRow}>
          <Text
            style={[styles.detailText, latest.isPoint && styles.scoringPlay]}
          >
            {latest.description}
          </Text>
        </View>

        <View style={styles.fieldFrame}>
          <View style={styles.court}>
            <VolleyballCourt
              isDark={isDark}
              awayColor={awayColor}
              homeColor={homeColor}
              awayLogo={awayLogo}
              homeLogo={homeLogo}
              scoringSide={scoringSide}
              animatePoint={isLive && active}
            />
          </View>
          <View style={styles.courtLabels}>
            {Object.entries(teams).map(([side, { code }]) => (
              <Text
                key={side}
                style={[
                  styles.eyebrow,
                  styles.courtLabel,
                  side === scoringSide && styles.scoringPlay,
                ]}
              >
                {side === scoringSide ? `Point to ${code}` : code}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
