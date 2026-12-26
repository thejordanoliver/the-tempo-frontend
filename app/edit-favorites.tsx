import SearchBar from "@/components/Explore/SearchBar";
import Button from "components/Buttons/Button";
import {
  CustomHeader,
  type EditFavoritesHeaderTab,
} from "components/CustomHeader";
import FavoriteSportsSelector from "components/Favorites/FavoriteSportsSelector";
import FavoriteTeamsSelector from "components/Favorites/FavoriteTeamsSelector";
import { AuthLink, AuthSubmitButton } from "components/Forms/AuthFormControls";
import PillTabs from "components/TabBars/PillTabs";
import { useNotifications } from "contexts/NotificationContext";
import { useFavoriteTeamsContext } from "contexts/FavoriteTeamsContext";
import { Colors, globalStyles } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useEditFavorites } from "hooks/UserHooks/useEditFavorites";
import { usePagerTabScrollProgress } from "hooks/usePagerTabScrollProgress";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  Keyboard,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
} from "components/PagerView";
import { EditFavoritesStyles as styles } from "styles/EditFavoriteStyles";
import { authFormStyles } from "styles/AuthFormStyles";

const ONBOARDING_TABS = [
  { value: "teams", label: "Teams" },
  { value: "sports", label: "Leagues" },
] as const;

export default function EditFavoritesScreen() {
  const navigation = useNavigation();
  const router = useScopedRouter();
  const { onboarding } = useLocalSearchParams<{ onboarding?: string }>();
  const isOnboarding = onboarding === "1";
  const { resolvedColorScheme } = usePreferences();
  const { unreadNotificationCount } = useNotifications();
  const { width: screenWidth } = useWindowDimensions();
  const isDark = resolvedColorScheme === "dark";
  const { directoryError, refreshDirectory } = useFavoriteTeamsContext();
  const global = globalStyles(isDark);
  const authStyles = authFormStyles(isDark);
  const pagerRef = useRef<PagerView>(null);
  const [selectedTab, setSelectedTab] =
    useState<EditFavoritesHeaderTab>("teams");
  const {
    scrollProgress: homeTabScrollProgress,
    handlePageScroll,
    syncPageScrollProgress,
  } = usePagerTabScrollProgress();
  const finishOnboarding = useCallback(() => {
    Keyboard.dismiss();
    router.replace("/profile-loading");
  }, [router]);
  const {
    activeSearch,
    sportSearch,
    filteredTeams,
    draftFavoriteTeams,
    draftFavoriteSports,
    teamsLoading,
    sportsLoading,
    sportsSaving,
    saving,
    screenBusy,
    saveDisabled,
    saveError,
    sportsLoadFailed,
    retrySports,
    handleSearchChange,
    handleToggleFavoriteTeam,
    handleToggleFavoriteSport,
    handleSave,
    handleCancel,
  } = useEditFavorites(
    selectedTab,
    isOnboarding ? finishOnboarding : undefined,
  );

  const handlePageSelected = useCallback(
    (event: PagerViewOnPageSelectedEvent) => {
      const index = event.nativeEvent.position;

      const nextTab: EditFavoritesHeaderTab = index === 0 ? "teams" : "sports";

      syncPageScrollProgress(index);
      setSelectedTab(nextTab);
    },
    [syncPageScrollProgress],
  );

  const handleHeaderTabPress = useCallback((tab: EditFavoritesHeaderTab) => {
    setSelectedTab(tab);

    pagerRef.current?.setPage(tab === "teams" ? 0 : 1);
  }, []);

  /**
   * 3-column phone layout.
   */
  const contentWidth = isOnboarding ? Math.min(screenWidth, 560) : screenWidth;
  const itemWidth = (contentWidth - 40 - 12 * (3 - 1)) / 3;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: !isOnboarding,
      header: () => (
        <CustomHeader
          tabName="Edit Favorites"
          editFavoritesSelectedTab={selectedTab}
          onEditTabPress={handleHeaderTabPress}
          homeScrollProgress={homeTabScrollProgress}
          unreadNotificationCount={unreadNotificationCount}
        />
      ),
    });
  }, [
    handleHeaderTabPress,
    homeTabScrollProgress,
    isOnboarding,
    navigation,
    selectedTab,
    unreadNotificationCount,
  ]);

  const editor = (
    <View style={[styles.container, isOnboarding && styles.onboardingEditor]}>
      {isOnboarding && (
        <View style={authStyles.headingGroup}>
          <Text accessibilityRole="header" style={authStyles.heading}>
            Pick your favorites
          </Text>
        </View>
      )}
      {isOnboarding && (
        <PillTabs<EditFavoritesHeaderTab>
          tabs={ONBOARDING_TABS}
          selectedValue={selectedTab}
          onChange={handleHeaderTabPress}
        />
      )}
      {directoryError && selectedTab === "teams" && (
        <Pressable
          onPress={() => void refreshDirectory()}
          accessibilityRole="button"
          style={{ padding: 12 }}
        >
          <Text
            style={[
              global.caption,
              { color: isDark ? Colors.dark.blue : Colors.light.blue },
            ]}
          >
            Volleyball teams could not load. Tap to retry.
          </Text>
        </Pressable>
      )}
      {isOnboarding && sportsLoadFailed && (
        <AuthLink
          text="Couldn’t load leagues. Try again"
          onPress={retrySports}
        />
      )}
      <SearchBar
        visible
        value={activeSearch}
        onFocus={() => {}}
        onBlur={() => {}}
        onChangeText={handleSearchChange}
        placeholder={
          selectedTab === "teams"
            ? "Search teams..."
            : isOnboarding
              ? "Search leagues..."
              : "Search sports..."
        }
      />

      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={0}
        onPageScroll={handlePageScroll}
        onPageSelected={handlePageSelected}
      >
        <View key="teams" style={styles.selectorContainer}>
          <FavoriteTeamsSelector
            teams={filteredTeams}
            favorites={draftFavoriteTeams}
            toggleFavorite={handleToggleFavoriteTeam}
            itemWidth={itemWidth}
            loading={teamsLoading}
          />
        </View>

        <View key="sports" style={styles.selectorContainer}>
          <FavoriteSportsSelector
            favorites={draftFavoriteSports}
            loading={sportsLoading}
            saving={sportsSaving}
            toggleFavorite={handleToggleFavoriteSport}
            itemWidth={itemWidth}
            search={sportSearch}
          />
        </View>
      </PagerView>

      {isOnboarding ? (
        <View style={styles.onboardingActions}>
          {!!saveError && (
            <Text accessibilityRole="alert" style={authStyles.error}>
              {saveError}
            </Text>
          )}
          <AuthSubmitButton
            text={saving ? "Saving…" : "Save"}
            onPress={() => void handleSave()}
            disabled={
              saveDisabled ||
              (draftFavoriteTeams.length === 0 &&
                draftFavoriteSports.length === 0)
            }
            busy={saving}
          />
          <AuthLink
            text="Skip for now"
            onPress={handleCancel}
            disabled={saving}
            style={styles.skipButton}
          />
        </View>
      ) : (
        <View style={styles.buttonContainer}>
          <Button
            isDark={isDark}
            onPress={handleCancel}
            disabled={screenBusy}
            variant="outline"
            style={styles.button}
          >
            Cancel
          </Button>

          <Button
            isDark={isDark}
            onPress={handleSave}
            disabled={saveDisabled}
            variant="filled"
            style={styles.button}
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        </View>
      )}
    </View>
  );

  return isOnboarding ? (
    <SafeAreaView style={styles.safeArea}>{editor}</SafeAreaView>
  ) : (
    editor
  );
}
