import { Ionicons } from "@expo/vector-icons";
import { Colors, Fonts, activeOpacity } from "constants/styles";
import { HeaderTitle } from "expo-router/react-navigation";
import {
  Animated,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { CustomHeaderStyles } from "../../styles/CustomHeaderStyles";
import { HeaderImageSource } from "@/utils/customheader/types";

type LeagueHeaderProps = {
  selectedConference?: unknown | null;
  selectedConferenceName?: string;
  tabName?: string;
  onOpenLeagueModal?: () => void;
  rotate: Animated.AnimatedInterpolation<string | number>;
  isDark: boolean;
  logo?: HeaderImageSource;
  hasLeagueColor?: boolean;
  leftInset: number;
  rightInset: number;
};

export function LeagueHeader({
  selectedConference,
  selectedConferenceName,
  tabName,
  onOpenLeagueModal,
  rotate,
  isDark,
  hasLeagueColor = false,
  leftInset,
  rightInset,
}: LeagueHeaderProps) {
  const { width } = useWindowDimensions();
  const styles = CustomHeaderStyles(isDark, width);

  const textStyle = {
    flexShrink: 1,
    fontFamily: Fonts.REGULAR,
    fontSize: 20,
    color: isDark ? Colors.white : Colors.black,
    textAlign: "center" as const,
  };

  const brandedTextStyle = {
    flexShrink: 1,
    fontFamily: Fonts.REGULAR,
    fontSize: 20,
    color: Colors.white,
    textAlign: "center" as const,
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.leagueHeaderContainer,
        { left: leftInset, right: rightInset },
      ]}
    >
      <TouchableOpacity
        accessibilityState={{ disabled: !onOpenLeagueModal }}
        activeOpacity={activeOpacity}
        accessibilityRole={onOpenLeagueModal ? "button" : "header"}
        accessibilityLabel={selectedConferenceName || tabName}
        accessibilityHint={
          onOpenLeagueModal
            ? "Opens the league or conference selector"
            : undefined
        }
        onPress={onOpenLeagueModal}
        style={styles.leagueHeaderButton}
        disabled={!onOpenLeagueModal}
      >
        {onOpenLeagueModal ? <View style={styles.leagueHeaderChevron} /> : null}
        <HeaderTitle
          style={
            selectedConference || hasLeagueColor ? brandedTextStyle : textStyle
          }
        >
          {selectedConferenceName || tabName}
        </HeaderTitle>

        {onOpenLeagueModal ? (
          <Animated.View
            style={[styles.leagueHeaderChevron, { transform: [{ rotate }] }]}
          >
            <Ionicons
              name="chevron-down"
              size={styles.leagueHeaderChevron.width}
              color={
                selectedConference || hasLeagueColor || isDark
                  ? Colors.white
                  : Colors.black
              }
            />
          </Animated.View>
        ) : null}
      </TouchableOpacity>
    </View>
  );
}
