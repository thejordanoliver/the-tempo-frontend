import {
  Oswald_200ExtraLight,
  Oswald_300Light,
  Oswald_400Regular,
  Oswald_500Medium,
  Oswald_600SemiBold,
  Oswald_700Bold,
  useFonts,
} from "@expo-google-fonts/oswald";
import { useScopedRouter } from "hooks/useScopedRouter";

import {
  BarlowCondensed_300Light,
  BarlowCondensed_400Regular,
  BarlowCondensed_500Medium,
  BarlowCondensed_600SemiBold,
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
} from "@expo-google-fonts/barlow-condensed";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
  Stack,
  ThemeProvider,
  useGlobalSearchParams,
  usePathname,
} from "expo-router";
import {
  hideAsync,
  preventAutoHideAsync,
  setOptions,
} from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useRef, useState } from "react";
import { Image } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import BadgeUnlockedModal from "../components/Badges/BadgeUnlockedModal";
import { CustomHeader } from "../components/CustomHeader";
import { CurrentProfileContext } from "contexts/CurrentProfileContext";
import { ProfileTabAvatarContext } from "contexts/ProfileTabAvatarContext";
import ForegroundNotificationBanner from "../components/Notifications/ForegroundNotificationBanner";
import { Colors } from "../constants/styles";
import { ExploreWidgetsProvider } from "../contexts/ExploreWidgetsContext";
import { FavoriteTeamsProvider } from "../contexts/FavoriteTeamsContext";
import { MessagesProvider } from "../contexts/MessagesContext";
import {
  NotificationProvider,
  useNotifications,
} from "../contexts/NotificationContext";
import {
  PreferencesProvider,
  usePreferences,
} from "../contexts/PreferencesContext";
import { useBadgeRealtimeNotifications } from "../hooks/ForumHooks/useBadgeRealtimeNotifications";
import { useAuth } from "../hooks/UserHooks/useAuth";
import { useProfile } from "../hooks/UserHooks/useProfile";
import { useBadgeNotificationStore } from "../store/badgeNotificationStore";
import { clearAuthSession, getAccessToken } from "../utils/apiClient";
import { preloadFollowing } from "services/followsApi";
import { getAuthSessionVersion } from "utils/auth/authSessionLifecycle";
import { initializeCrashReporting } from "utils/observability/crashReporting";
import { parseImageUrl } from "utils/ui/imageUtils";

export { RootErrorBoundary as ErrorBoundary } from "components/RootErrorBoundary";

initializeCrashReporting();

preventAutoHideAsync().catch(() => {});

setOptions({
  duration: 1000,
  fade: true,
});

const CustomDarkTheme = {
  ...NavigationDarkTheme,
  colors: {
    ...NavigationDarkTheme.colors,
    background: Colors.black,
    text: Colors.white,
    card: Colors.dark.background,
    border: Colors.dark.gray,
  },
};

const CustomLightTheme = {
  ...NavigationLightTheme,
  colors: {
    ...NavigationLightTheme.colors,
    background: Colors.white,
    text: Colors.black,
    card: Colors.light.background,
    border: Colors.light.gray,
  },
};

const publicRoutes = [
  "/login",
  "/forgot-password",
  "/settings/deleteaccountsplash",
];

function BadgeRealtimeBridge({
  token,
  userId,
}: {
  token?: string | null;
  userId?: number | string | null;
}) {
  useBadgeRealtimeNotifications({ token, userId });

  return null;
}

function AppLayout() {
  const pathname = usePathname();
  const { league: routeLeague } = useGlobalSearchParams<{ league?: string }>();

  const { resolvedColorScheme } = usePreferences();

  const { clearCenterNotifications, refreshTeamSubscriptions } =
    useNotifications();

  const isDark = resolvedColorScheme === "dark";

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(
      Colors[resolvedColorScheme].background,
    ).catch((error) => console.warn("Failed to update app background:", error));
  }, [resolvedColorScheme]);

  const router = useScopedRouter();

  const { user, token, loadingUser } = useAuth();
  const currentProfile = useProfile();
  const { isLoading: loadingProfile, loadProfile } = currentProfile;
  const preloadedSession = useRef<number | null>(null);
  const viewerId = user?.id == null ? null : String(user.id);
  const sessionVersion = getAuthSessionVersion();
  const profileImageUri = parseImageUrl(
    (user?.profile_image ?? user?.profileImage)?.trim(),
  );

  useEffect(() => {
    const controller = new AbortController();
    void preloadFollowing(viewerId, sessionVersion, controller.signal);
    return () => controller.abort();
  }, [sessionVersion, viewerId]);

  useEffect(() => {
    if (profileImageUri) {
      // Warm the image cache while the app restores its navigation state.
      void Image.prefetch(profileImageUri).catch(() => {});
    }
  }, [profileImageUri]);

  const [checkingStoredSession, setCheckingStoredSession] = useState(true);

  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname === `${route}/`,
  );

  useEffect(() => {
    let isMounted = true;

    const redirectIfUnauthenticated = async () => {
      if (loadingUser) {
        return;
      }

      if (user || isPublicRoute) {
        if (
          checkingStoredSession &&
          user &&
          token &&
          !isPublicRoute &&
          pathname !== "/profile-loading"
        ) {
          if (preloadedSession.current !== sessionVersion) {
            preloadedSession.current = sessionVersion;
            void loadProfile();
            return;
          }
          if (loadingProfile) return;
        }

        if (isMounted) {
          setCheckingStoredSession(false);
        }

        return;
      }

      try {
        const [accessToken, values] = await Promise.all([
          getAccessToken(),
          AsyncStorage.multiGet(["userId", "username"]),
        ]);

        const stored: Record<string, string | null> =
          Object.fromEntries(values);

        const parsedUserId = stored.userId
          ? Number.parseInt(stored.userId, 10)
          : NaN;

        if (!isMounted) return;

        if (
          accessToken &&
          stored.userId &&
          stored.username &&
          !Number.isNaN(parsedUserId)
        ) {
          setCheckingStoredSession(false);

          return;
        }

        useBadgeNotificationStore.getState().clearBadgeNotifications();

        clearCenterNotifications();

        await clearAuthSession(stored.userId);

        if (isMounted) {
          setCheckingStoredSession(false);

          router.replace("/login");
        }
      } catch {
        useBadgeNotificationStore.getState().clearBadgeNotifications();

        clearCenterNotifications();

        if (isMounted) {
          setCheckingStoredSession(false);

          router.replace("/login");
        }
      }
    };

    redirectIfUnauthenticated();

    return () => {
      isMounted = false;
    };
  }, [
    checkingStoredSession,
    clearCenterNotifications,
    isPublicRoute,
    loadingProfile,
    loadingUser,
    loadProfile,
    pathname,
    router,
    sessionVersion,
    token,
    user,
  ]);

  useEffect(() => {
    if (pathname?.startsWith("/team/")) {
      void refreshTeamSubscriptions();
    }
  }, [pathname, routeLeague, refreshTeamSubscriptions]);

  useEffect(() => {
    if (!loadingUser && !checkingStoredSession) {
      hideAsync().catch(() => {
        // Prevents app crashes if the splash screen is already hidden.
      });
    }
  }, [loadingUser, checkingStoredSession]);

  if (loadingUser || checkingStoredSession) {
    return null;
  }

  const navigation = (
    <ThemeProvider value={isDark ? CustomDarkTheme : CustomLightTheme}>
      <MessagesProvider
        enabled={!isPublicRoute && Boolean(user && token)}
        token={token}
        userId={user?.id}
      >
        <Stack
          screenOptions={({ route }) => {
            const isTabScreen = route.name === "(tabs)";

            const isSplashScreen =
              route.name === "signup/success" ||
              route.name === "settings/deleteaccountsplash";

            const isProfileScreen = route.name === "profile";

            return {
              // Keep mounted screens in sync with app-wide preferences.
              freezeOnBlur: false,
              contentStyle: {
                backgroundColor: Colors[resolvedColorScheme].background,
              },
              headerShown: !isSplashScreen && !isTabScreen,

              header: !isSplashScreen
                ? ({ back, navigation, options }) => (
                    <CustomHeader
                      title={options.title ?? route.name}
                      onBack={back ? navigation.goBack : undefined}
                    />
                  )
                : undefined,

              gestureEnabled: !isTabScreen,

              animation: isProfileScreen
                ? "fade"
                : isSplashScreen
                  ? "fade"
                  : isTabScreen
                    ? "none"
                    : "default",

              gestureDirection: "horizontal",
            };
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

          <Stack.Screen
            name="league"
            options={{ headerShown: false, animation: "none" }}
          />

          <Stack.Screen
            name="+not-found"
            options={{ title: "Page Not Found" }}
          />

          <Stack.Screen name="login" options={{ headerShown: false }} />

          <Stack.Screen
            name="profile-loading"
            options={{
              headerShown: false,
              gestureEnabled: false,
              animation: "fade",
            }}
          />

          <Stack.Screen
            name="forgot-password"
            options={{ headerShown: false }}
          />

          <Stack.Screen
            name="settings/deleteaccountsplash"
            options={{
              animation: "fade",
              gestureEnabled: false,
              headerShown: false,
            }}
          />

          <Stack.Screen
            name="signup/success"
            options={{
              animation: "fade",
              gestureEnabled: false,
              headerShown: false,
            }}
          />
        </Stack>

        <StatusBar style={isDark ? "light" : "dark"} />

        {!isPublicRoute && (
          <>
            <BadgeRealtimeBridge token={token} userId={user?.id} />

            <ForegroundNotificationBanner />

            <BadgeUnlockedModal />
          </>
        )}
      </MessagesProvider>
    </ThemeProvider>
  );

  return (
    <CurrentProfileContext value={currentProfile}>
      <ProfileTabAvatarContext value={profileImageUri}>
        {navigation}
      </ProfileTabAvatarContext>
    </CurrentProfileContext>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Oswald_200ExtraLight,
    Oswald_300Light,
    Oswald_400Regular,
    Oswald_500Medium,
    Oswald_600SemiBold,
    Oswald_700Bold,
    BarlowCondensed_300Light,
    BarlowCondensed_400Regular,
    BarlowCondensed_500Medium,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
  });

  if (fontError) throw fontError;
  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PreferencesProvider>
        <BottomSheetModalProvider>
          <NotificationProvider>
            <FavoriteTeamsProvider>
              <ExploreWidgetsProvider>
                <AppLayout />
              </ExploreWidgetsProvider>
            </FavoriteTeamsProvider>
          </NotificationProvider>
        </BottomSheetModalProvider>
      </PreferencesProvider>
    </GestureHandlerRootView>
  );
}
