import { Text, View } from "react-native";
import { gameInfoStyles } from "styles/GameDetailStyles/GameInfoStyles";

type CenterInfoProps = {
  date: string;
  time: string;
  period: string | number;
  isDark: boolean;
  broadcast: string | null;
  state: string | null;
  gameStatusDescription: string | undefined;
  gameStatusShortDescription: string;
};

export function CenterInfo({
  date,
  time,
  period,
  isDark,
  broadcast,
  state,
  gameStatusDescription,
  gameStatusShortDescription,
}: CenterInfoProps) {
  const styles = gameInfoStyles(isDark);

  const description = gameStatusDescription?.trim() ?? "";
  const statusMessage =
    /^(canceled|cancelled|delayed|postponed|suspended|forfeit(?:ed)?)$/i.test(
      description,
    );
  const inProgress = state === "in" && !statusMessage;
  const isFinal = (state === "post" || state === "final") && !statusMessage;
  const isScheduled = state === "pre" && !statusMessage;
  const isEndOfSet = /^end of (period|set)$/i.test(description);
  const statusLabel = gameStatusShortDescription || description;

  return (
    <View style={styles.container}>
      {isFinal && (
        <View style={styles.infoWrapper}>
          <Text style={styles.finalText}>{statusLabel || "Final"}</Text>
          {date ? <View style={styles.finalStatusDivider} /> : null}
          {date ? <Text style={styles.finalText}>{date}</Text> : null}
        </View>
      )}

      {inProgress && (
        <View style={styles.infoWrapper}>
          <Text style={styles.date}>
            {isEndOfSet && typeof period === "string" && /\bSet$/i.test(period)
              ? `End of ${period}`
              : period || statusLabel || "Live"}
          </Text>
        </View>
      )}

      {isScheduled && (
        <View style={styles.infoWrapper}>
          {date ? <Text style={styles.date}>{date}</Text> : null}
          {date ? <View style={styles.statusDivider} /> : null}
          <Text style={styles.date}>{time || "TBD"}</Text>
        </View>
      )}

      {statusMessage && (
        <View style={styles.infoWrapper}>
          <Text style={styles.finalText}>{statusLabel}</Text>
        </View>
      )}

      {broadcast && (inProgress || isScheduled) && (
        <Text style={styles.broadcasts}>{broadcast}</Text>
      )}
    </View>
  );
}
