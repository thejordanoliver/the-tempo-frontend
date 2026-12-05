import { Tabs, usePathname } from "expo-router";
import { useContext } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useNavigationBarRowHeight,
  NavigationBarInsetContext,
} from "contexts/NavigationBarInsetContext";
import { ProfileTabAvatarContext } from "contexts/ProfileTabAvatarContext";
import NavigationBar from "../../components/NavigationBar";
import { usePreferences } from "../../contexts/PreferencesContext";

export default function TabLayout() {
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";
  const profileImageUri = useContext(ProfileTabAvatarContext);
  const insets = useSafeAreaInsets();
  const navigationBarRowHeight = useNavigationBarRowHeight();
  const pathname = usePathname();
  const pathSegments = pathname.split("/").filter(Boolean);
  const hideNavigationBar =
    pathSegments.includes("messages") ||
    pathSegments.at(-1) === "edit-favorites" ||
    pathname.endsWith("/settings/deleteaccountsplash");

  return (
    <NavigationBarInsetContext.Provider
      value={hideNavigationBar ? 0 : navigationBarRowHeight + insets.bottom}
    >
      <Tabs
        tabBar={(props) =>
          hideNavigationBar ? null : (
            <NavigationBar
              {...props}
              isDark={isDark}
              profileImageUri={profileImageUri}
            />
          )
        }
        screenOptions={{
          // Inactive tabs still need to receive app-wide theme changes.
          freezeOnBlur: false,
          tabBarStyle: { position: "absolute", backgroundColor: "transparent" },
        }}
      >
        <Tabs.Screen
          name="(home)"
          options={{
            title: "Home",
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="(league)"
          options={{
            title: "Leagues",
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="(explore)"
          options={{
            title: "Explore",
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="(profile)"
          options={{
            title: "Profile",
            headerShown: false,
          }}
        />
      </Tabs>
    </NavigationBarInsetContext.Provider>
  );
}
