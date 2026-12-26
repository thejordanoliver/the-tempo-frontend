import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { usePreferences } from "contexts/PreferencesContext";
import { useEffect, useRef } from "react";
import { Text, View } from "react-native";
import { GamePreviewModalStyles } from "styles/ModalsStyles/GamePreviewModalStyles";
import type { BasketballGame } from "types/basketball/basketball";
import { formatDate, formatTime, safeDate } from "utils/common/dateUtils";
import { getEyblTeamLogo } from "utils/games/eybl";
import { formatPeriod } from "utils/games/games";
import { CenterInfo } from "../GameDetails/CenterInfo";
import { TeamRow } from "../GameDetails/TeamRow";

const SNAP_POINTS = ["40%"];

export default function EyblGamePreview({
  game,
  onClose,
}: {
  game: BasketballGame;
  onClose: () => void;
}) {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const styles = GamePreviewModalStyles({ isDark });
  const sheet = useRef<BottomSheetModal>(null);
  const date = safeDate(game.date);
  const { state, description, shortDetail, displayClock, period } = game.status;

  useEffect(() => {
    const frame = requestAnimationFrame(() => sheet.current?.present());
    return () => cancelAnimationFrame(frame);
  }, []);

  function renderTeam(team: BasketballGame["home"], isHome: boolean) {
    return (
      <TeamRow
        id={team.id}
        name={team.name ?? "TBD"}
        logo={getEyblTeamLogo(team, isDark)}
        rank={team.rank}
        score={team.score}
        record=""
        bonusState={null}
        state={state}
        gameStatusDescription={description}
        isWinner={team.winner}
        isHome={isHome}
        league="eybl"
        isActive={false}
        isDark={isDark}
      />
    );
  }

  return (
    <BottomSheetModal
      ref={sheet}
      snapPoints={SNAP_POINTS}
      enableDynamicSizing={false}
      onDismiss={onClose}
      backdropComponent={(props) => (
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
        />
      )}
      handleStyle={styles.handleStyle}
      handleIndicatorStyle={styles.handleIndicatorStyle}
      backgroundStyle={styles.backgroundStyle}
    >
      <BottomSheetView style={styles.blurViewContainer}>
        {game.headline ? (
          <Text style={styles.headlineText}>{game.headline}</Text>
        ) : null}
        <View style={styles.gameHeaderContainer}>
          {renderTeam(game.away, false)}
          <CenterInfo
            date={formatDate(date)}
            time={formatTime(date)}
            period={formatPeriod({ period })}
            clock={displayClock ?? ""}
            broadcast={null}
            state={state}
            gameStatusDescription={description}
            gameStatusShortDescription={shortDetail}
            isDark={isDark}
          />
          {renderTeam(game.home, true)}
        </View>
        {game.venue?.name ? (
          <Text style={styles.headlineText}>{game.venue.name}</Text>
        ) : null}
      </BottomSheetView>
    </BottomSheetModal>
  );
}
