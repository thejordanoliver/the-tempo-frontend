import { globalStyles } from "constants/styles";
import { Image, Text, View } from "react-native";
import { AwardTableStyles } from "styles/LeagueStyles/AwardTableSyles";

type TeamStat = {
  id: number | string;
  code: string | null;
  name: string;
  value: number;
  logo: string | null;
};

type Props = {
  teams: TeamStat[];
  metric: "awards" | "championships";
  isDark: boolean;
};

export default function TopThreeTeams({ teams, metric, isDark }: Props) {
  const styles = AwardTableStyles(isDark);
  const typography = globalStyles(isDark);
  const leaders = teams.slice(0, 3);

  return (
    <View style={styles.leaders}>
      <Text
        accessibilityRole="header"
        style={[typography.title, styles.sectionTitle]}
      >
        {metric === "awards" ? "Most awards" : "Most championships"}
      </Text>
      <View style={styles.leaderGrid}>
        {leaders.map(({ id, code, name, value, logo }) => (
          <View
            key={id}
            accessible
            accessibilityLabel={`${name}, ${value} ${metric}`}
            style={[
              styles.leader,
              value === leaders[0].value && styles.firstLeader,
            ]}
          >
            <Image
              source={logo ? { uri: logo } : undefined}
              style={styles.leaderLogo}
              resizeMode="contain"
              aria-hidden
            />

            <Text style={[typography.subheading, styles.centeredText]}>
              {value}
            </Text>
            <Text style={[typography.label, styles.centeredText]}>
              {code || name}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
