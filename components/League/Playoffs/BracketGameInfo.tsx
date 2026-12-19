import { BasesIndicator as BaseballBasesIndicator } from "components/Sports/Baseball/GameDetails/BasesIndicator";
import { Text, View } from "react-native";
import type { PlayoffCurrentGame } from "types/playoffs";
import { formatDate, formatTime } from "utils/common/dateUtils";
import { formatPeriod, getBroadcastDisplay } from "utils/games/games";
import { bracketCardStyles } from "../../../styles/GamecardStyles/BracketCardStyles";

/** Match regular square cards; the backend supplies the selected game. */
export default function BracketGameInfo({
  game,
  isDark,
}: {
  game?: PlayoffCurrentGame | null;
  isDark: boolean;
}) {
  const styles = bracketCardStyles(isDark);
  const date = game?.date ? new Date(game.date) : null;
  const validDate = date && !Number.isNaN(date.getTime()) ? date : null;
  const period = formatPeriod({
    period: game?.period,
    isNHL: game?.league === "nhl",
  });
  const description = game?.description ?? "";
  const interrupted = /delay|cancel|postpon|forfeit|suspend/i.test(description);
  const isLive = game?.state === "in" && !interrupted;
  const endOfPeriod = /end of|end period|end inning/i.test(description);
  const broadcast = getBroadcastDisplay(game?.broadcasts ?? [], true);
  const renderStatus = () => {
    if (!game) return <Text style={styles.date}>TBD</Text>;
    if (interrupted || /halftime/i.test(description))
      return <Text style={styles.finalText}>{description}</Text>;
    if (endOfPeriod) return <Text style={styles.clock}>{game.detail}</Text>;
    if (game.state === "in") {
      if (game.league === "mlb")
        return (
          <>
            <Text style={styles.date}>{game.detail}</Text>
            {game.situation ? (
              <>
                <View style={styles.basesContainer}>
                  <BaseballBasesIndicator
                    size={8}
                    bases={game.situation}
                    isDark={isDark}
                  />
                </View>
                {game.situation.outs != null ? (
                  <Text style={styles.outs}>
                    {game.situation.outs} out
                    {game.situation.outs === 1 ? "" : "s"}
                  </Text>
                ) : null}
              </>
            ) : null}
            <Text style={styles.broadcast}>{broadcast}</Text>
          </>
        );
      return (
        <>
          {period && game.clock ? (
            <View style={styles.infoWrapper}>
              <Text style={styles.period}>{period}</Text>
              <View style={styles.divider} />
              <Text style={styles.clock}>{game.clock}</Text>
            </View>
          ) : game.detail && !/^(live|in progress)$/i.test(game.detail) ? (
            <Text style={styles.clock}>{game.detail}</Text>
          ) : null}
          {game.situation?.downDistance ? (
            <Text style={styles.downDistance}>
              {game.situation.downDistance}
            </Text>
          ) : null}
        </>
      );
    }
    if (game.state === "post")
      return (
        <View>
          <Text style={styles.finalText}>{game.detail ?? "Final"}</Text>
          {validDate ? (
            <Text style={styles.finalText}>{formatDate(validDate)}</Text>
          ) : null}
        </View>
      );
    return (
      <View>
        <Text style={styles.date}>
          {validDate ? formatDate(validDate) : "TBD"}
        </Text>
        <Text style={styles.date}>
          {game.detail?.includes("TBD")
            ? "TBD"
            : validDate
              ? formatTime(validDate)
              : "TBD"}
        </Text>
        {game.league === "mlb" ? (
          <Text style={styles.broadcast}>{broadcast}</Text>
        ) : null}
      </View>
    );
  };
  return (
    <View style={styles.info} testID="bracket-current-game">
      {isLive ? <Text style={styles.live}>LIVE</Text> : null}
      {renderStatus()}
    </View>
  );
}
