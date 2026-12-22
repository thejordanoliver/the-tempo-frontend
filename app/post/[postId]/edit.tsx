import Button from "components/Buttons/Button";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import { CustomHeader } from "components/CustomHeader";
import { Colors, globalStyles } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useEditPost } from "hooks/ForumHooks/useEditPost";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { useScopedRouter } from "hooks/useScopedRouter";
import { useCallback, useLayoutEffect } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createPostStyles } from "styles/ForumStyles/CreatePostStyles";

export default function EditPostScreen() {
  const params = useLocalSearchParams();
  const postId = typeof params.postId === "string" ? params.postId : null;
  const navigation = useNavigation();
  const router = useScopedRouter();
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";

  const close = useCallback(() => {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else if (postId) {
      router.replace({ pathname: "/post/[postId]", params: { postId } });
    } else {
      router.replace("/");
    }
  }, [postId, router]);

  useLayoutEffect(() => {
    navigation.setOptions({
      header: () => <CustomHeader title="Edit post" onBack={close} />,
    });
  }, [close, navigation]);

  const handleSaved = () => {
    if (navigation.isFocused()) close();
  };

  if (!postId) {
    const global = globalStyles(isDark);
    return (
      <View style={global.emptyContainer}>
        <Text accessibilityRole="alert" style={global.errorText}>
          Invalid post ID.
        </Text>
      </View>
    );
  }

  return (
    <PostEditor
      key={postId}
      postId={postId}
      isDark={isDark}
      onSaved={handleSaved}
    />
  );
}

function PostEditor({
  postId,
  isDark,
  onSaved,
}: {
  postId: string;
  isDark: boolean;
  onSaved: () => void;
}) {
  const {
    text,
    setText,
    loading,
    loadError,
    retry,
    saving,
    saveError,
    canSave,
    save,
  } = useEditPost(postId);
  const navigationContentStyle = useNavigationBarContentStyle();
  const { bottom } = useSafeAreaInsets();
  const global = globalStyles(isDark);
  const composer = createPostStyles(isDark);
  const colors = isDark ? Colors.dark : Colors.light;

  if (loading) {
    return (
      <View style={global.emptyContainer} accessibilityState={{ busy: true }}>
        <CustomActivityIndicator />
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={[global.emptyContainer, styles.errorState]}>
        <Text accessibilityRole="alert" style={global.errorText}>
          {loadError}
        </Text>
        <Button isDark={isDark} variant="outline" onPress={retry}>
          Retry
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={navigationContentStyle([
          styles.content,
          { paddingBottom: bottom + 16 },
        ])}
      >
        <TextInput
          accessibilityLabel="Post text"
          style={[
            composer.textInput,
            styles.input,
            { backgroundColor: colors.itemBackground },
          ]}
          multiline
          editable={!saving}
          value={text}
          onChangeText={setText}
          placeholder="Write your post…"
          placeholderTextColor={colors.secondaryText}
        />
        {saveError && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={global.errorText}
          >
            {saveError}
          </Text>
        )}
        <Button
          isDark={isDark}
          disabled={!canSave}
          accessibilityState={{ busy: saving }}
          onPress={async () => {
            if (await save()) onSaved();
          }}
        >
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 12, gap: 12 },
  input: { borderRadius: 8 },
  errorState: { gap: 12, padding: 12 },
});
