import assert from "node:assert/strict";
import test from "node:test";
import { CanceledError } from "axios";
import { cloneElement } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { authSessionHarness } from "./helpers/authSessionHarness.mjs";
import {
  deferred,
  flush,
  sportsHookHarness,
} from "./helpers/sportsHookHarness.mjs";

function setup() {
  const auth = authSessionHarness();
  const revocation = deferred();
  const calls = [];
  const hook = sportsHookHarness();
  Object.assign(hook.modules, {
    "utils/apiClient": auth.api,
    "utils/auth/authSessionLifecycle": auth.lifecycle,
    "@react-native-async-storage/async-storage": auth.asyncStorage,
    axios: {
      CanceledError,
      post: (...args) => {
        calls.push(args);
        return revocation.promise;
      },
    },
    "hooks/useScopedRouter": { useScopedRouter: () => ({ replace() {} }) },
    "services/notificationSocket": { disconnectNotificationSocket() {} },
    "store/badgeNotificationStore": {
      useBadgeNotificationStore: {
        getState: () => ({ clearBadgeNotifications() {} }),
      },
    },
    "store/useLikesStore": {
      useLikesStore: { getState: () => ({ setUser() {} }) },
    },
  });
  hook.start(hook.load("hooks/UserHooks/useAuth.ts").useAuth);
  return { auth, hook, revocation, calls };
}

test("logout clears credentials and resolves while server revocation is still stalled", async () => {
  const { auth, hook, revocation, calls } = setup();
  try {
    await flush();
    assert.equal(hook.state.user.id, 7);
    auth.storage.set("authUser", JSON.stringify({ id: 7 }));
    await hook.state.logout();
    await flush();
    assert.equal(hook.state.user, null);
    assert.equal(hook.state.token, null);
    assert.equal(auth.storage.has("userId"), false);
    assert.equal(auth.storage.has("authUser"), false);
    assert.deepEqual(auth.tokens, { access: null, refresh: null });
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1].refreshToken, "refresh-A");
    assert.equal(calls[0][2].timeout, 15_000);
    assert.equal(calls[0][2].headers, undefined);
    await auth.switchAccount();
    revocation.reject(new Error("offline"));
    await flush();
    assert.equal(hook.state.user.id, 9);
    assert.equal(hook.state.token, "access-B");
    assert.equal(auth.tokens.access, "access-B");
    assert.deepEqual(auth.redirects, []);
  } finally {
    hook.stop();
  }
});

test("the profile keeps its outgoing content visible during logout and drops it for the next session", async () => {
  const screen = sportsHookHarness();
  const logout = deferred();
  let header;
  let authListener;
  let sessionVersion = 0;
  let logoutCalls = 0;
  let profile = {
    currentUserId: 7,
    username: "account-a",
    profileImage: "https://example.test/avatar-a.png",
  };
  const navigation = {
    addListener: () => () => {},
    setOptions: (options) => {
      header = options.header();
    },
  };
  Object.assign(screen.react, {
    cloneElement,
    useLayoutEffect: screen.react.useEffect,
  });
  Object.assign(screen.modules, {
    "react/jsx-runtime": jsxRuntime,
    "react-native": {
      Animated: { Value: class {} },
      ScrollView: "ScrollView",
      View: "View",
      useWindowDimensions: () => ({ width: 400 }),
    },
    "expo-router": { useFocusEffect() {}, useNavigation: () => navigation },
    "components/CustomHeader": { CustomHeader: "CustomHeader" },
    "components/Skeletons/SkeletonProfileScreen": {
      SkeletonProfileScreen: "ProfileSkeleton",
    },
    "contexts/PreferencesContext": {
      usePreferences: () => ({ resolvedColorScheme: "light" }),
    },
    "contexts/FavoriteTeamsContext": {
      useFavoriteTeamsContext: () => ({
        allTeams: [],
        favorites: [],
        ready: true,
        favoriteSportsReady: true,
      }),
    },
    "hooks/useFavoritesDragScroll": {
      useFavoritesDragScroll: () => ({ scrollProps: {}, dragScroll: {} }),
    },
    "hooks/useNavigationBarContentStyle": {
      useNavigationBarContentStyle: () => (style) => style,
    },
    "hooks/useProfilePredictions": { useProfilePredictions: () => ({}) },
    "hooks/UserHooks/useAuth": {
      useAuth: () => ({
        logout: () => {
          logoutCalls++;
          return logout.promise;
        },
      }),
    },
    "contexts/CurrentProfileContext": { useCurrentProfile: () => profile },
    "hooks/useScopedRouter": { useScopedRouter: () => ({}) },
    "@/hooks/ForumHooks/useBadges": { useBadges: () => ({}) },
    "@/hooks/ForumHooks/useBookmarkedPosts": { useBookmarkedPosts: () => ({}) },
    "@/hooks/UserHooks/useUserPosts": { useUserPosts: () => ({}) },
    "store/followersStore": { useFollowersStore: () => ({}) },
    "store/profileRefreshStore": { useProfileRefreshStore: () => ({}) },
    "store/settingsModalStore": { useSettingsModalStore: () => ({}) },
    "styles/ProfileStyles/ProfileScreenStyles": { profileStyles: () => ({}) },
    "utils/navigation/predictionGameNavigation": {},
    "utils/apiClient": {
      subscribeAuthSession: (listener) => {
        authListener = listener;
        return () => {};
      },
    },
    "utils/auth/authSessionLifecycle": {
      getAuthSessionVersion: () => sessionVersion,
      isAuthSessionCurrent: (version) => version === sessionVersion,
    },
  });
  for (const path of [
    "@/components/Badges/ProfileBadgeSection",
    "@/components/FanPrediction/ProfilePredictions",
    "@/components/Favorites/ProfileFavoritesSection",
    "@/components/TabBars/TabBar",
    "components/ConfirmModal",
    "components/CustomActivityIndicator",
    "components/Forum/Forum",
    "components/Profile/BioSection",
    "components/Profile/FollowStats",
    "components/Profile/ProfileBanner",
    "components/Profile/ProfileHeader",
  ])
    screen.modules[path] = path;

  screen.start(screen.load("app/(tabs)/(profile)/profile.tsx").default);
  const content = () => screen.state.props.children[0];
  const avatar = () => content().props.children[0].props.profileImage;
  const modal = () => screen.state.props.children[1].props;

  try {
    header.props.onLogout();
    await flush();
    modal().onCancel();
    modal().onDismiss();
    assert.equal(logoutCalls, 0);
    header.props.onLogout();
    await flush();
    modal().onConfirm();
    assert.equal(logoutCalls, 0);
    await flush();
    modal().onDismiss();
    assert.equal(logoutCalls, 1);

    sessionVersion++;
    authListener({ accessToken: null });
    profile = { currentUserId: null, username: null, profileImage: null };
    screen.update();
    await flush();
    assert.equal(header.props.title, "@account-a");
    assert.equal(avatar(), "https://example.test/avatar-a.png");
    assert.equal(content().props.pointerEvents, "none");
    logout.resolve();
    await flush();
    assert.equal(avatar(), "https://example.test/avatar-a.png");

    sessionVersion++;
    profile = {
      currentUserId: 9,
      username: "account-b",
      profileImage: "https://example.test/avatar-b.png",
    };
    authListener({ accessToken: "access-B" });
    await flush();
    assert.equal(header.props.title, "@account-b");
    assert.equal(avatar(), "https://example.test/avatar-b.png");
  } finally {
    screen.stop();
  }
});
