import CustomActivityIndicator from "components/CustomActivityIndicator";
import { AuthLink, AuthSubmitButton } from "components/Forms/AuthFormControls";
import AuthFormLayout from "components/Forms/AuthFormLayout";
import { useCurrentProfile } from "contexts/CurrentProfileContext";
import { usePreferences } from "contexts/PreferencesContext";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useAuth } from "hooks/UserHooks/useAuth";
import { useProfileFavorites } from "hooks/UserHooks/useProfileFavorites";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { authFormStyles } from "styles/AuthFormStyles";
import {
  getAuthSessionVersion,
  isAuthSessionCurrent,
} from "utils/auth/authSessionLifecycle";

const MINIMUM_LOADING_MS = 1_000;

export default function ProfileLoadingScreen() {
  const router = useScopedRouter();
  const { resolvedColorScheme } = usePreferences();
  const styles = authFormStyles(resolvedColorScheme === "dark");
  const { logout } = useAuth();
  const [sessionVersion] = useState(getAuthSessionVersion);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [elapsedAttempt, setElapsedAttempt] = useState(-1);
  const [result, setResult] = useState<{
    attempt: number;
    userId: number | null;
  } | null>(null);
  const { loadProfile } = useCurrentProfile();
  const finished = result?.attempt === attempt;
  const currentUserId = finished ? result.userId : null;
  const { waitingForFavorites } = useProfileFavorites(currentUserId);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () => setElapsedAttempt(attempt),
      MINIMUM_LOADING_MS,
    );
    void loadProfile({ requireFresh: true }).then((userId) => {
      if (active) setResult({ attempt, userId });
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt, loadProfile]);

  const hasShownLongEnough = elapsedAttempt === attempt;

  useEffect(() => {
    if (
      hasShownLongEnough &&
      !waitingForFavorites &&
      currentUserId !== null &&
      isAuthSessionCurrent(sessionVersion)
    ) {
      router.replace("/profile");
    }
  }, [
    currentUserId,
    hasShownLongEnough,
    router,
    sessionVersion,
    waitingForFavorites,
  ]);

  const failed = hasShownLongEnough && finished && currentUserId === null;

  return (
    <AuthFormLayout includeTopInset contentContainerStyle={styles.content}>
      <View style={[styles.panel, { alignItems: "center" }]}>
        {failed ? (
          <>
            <Text accessibilityRole="alert" style={styles.label}>
              Couldn’t load your profile.
            </Text>
            <AuthSubmitButton
              text="Try again"
              onPress={() => setAttempt((previous) => previous + 1)}
              disabled={isSigningOut}
            />
            <AuthLink
              text="Sign out"
              onPress={() => {
                setIsSigningOut(true);
                void logout().finally(() => setIsSigningOut(false));
              }}
              disabled={isSigningOut}
            />
          </>
        ) : (
          <>
            <CustomActivityIndicator />
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.secondary, { textAlign: "center" }]}
            >
              Just a moment while we get things ready for you.
            </Text>
          </>
        )}
      </View>
    </AuthFormLayout>
  );
}
