import { NavigationBarInsetContext } from "contexts/NavigationBarInsetContext";
import { useNavigationBarContentStyle } from "hooks/useNavigationBarContentStyle";
import { CustomHeader } from "@/components/CustomHeader";
import { PostItem } from "@/components/Forum/PostItem/PostItem";
import { GiphySearchModal } from "@/components/Messages/GiphySearchModal";
import { Ionicons } from "@expo/vector-icons";
import ConfirmModal from "components/ConfirmModal";
import CustomActivityIndicator from "components/CustomActivityIndicator";
import { CommentItem } from "components/Forum/CommentItem";
import MessageAttachmentMenu from "components/Messages/MessageAttachmentMenu";
import { activeOpacity, Colors, Fonts, globalStyles } from "constants/styles";
import { usePreferences } from "contexts/PreferencesContext";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { useCommentThread } from "hooks/ForumHooks/useCommentThread";
import { useScopedRouter } from "hooks/useScopedRouter";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  FlatList,
  Image,
  Keyboard,
  ListRenderItem,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ForumComment, ForumCommentAttachment } from "types/forum";

export default function CommentThreadScreen() {
  const navigationBarInset = useContext(NavigationBarInsetContext);
  const navigationContentStyle = useNavigationBarContentStyle();
  const params = useLocalSearchParams();
  const postId = typeof params.postId === "string" ? params.postId : null;
  const { resolvedColorScheme } = usePreferences();
  const isDark = resolvedColorScheme === "dark";

  const styles = useMemo(() => commentThreadStyles(isDark), [isDark]);
  const global = useMemo(() => globalStyles(isDark), [isDark]);

  const navigation = useNavigation();
  const router = useScopedRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const listRef = useRef<FlatList<ForumComment>>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const [keyboardOffset] = useState(() => new Animated.Value(0));
  const hasExitedAfterDeleteRef = useRef(false);

  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<ForumComment | null>(null);
  const [selectedAttachment, setSelectedAttachment] =
    useState<ForumCommentAttachment | null>(null);
  const [attachmentMenuVisible, setAttachmentMenuVisible] = useState(false);
  const [gifModalVisible, setGifModalVisible] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const {
    currentUserId,
    post,
    comments,
    loading,
    submitting,
    alertConfig,
    setAlertConfig,
    postComment,
    postReply,
    editComment,
    deleteComment,
    deletePost,
    updatePost,
  } = useCommentThread(postId);

  const isSendDisabled =
    (newComment.trim().length === 0 && selectedAttachment === null) ||
    submitting;

  const composerPlaceholder = replyingTo
    ? selectedAttachment
      ? "Add a reply caption..."
      : `Reply to @${replyingTo.username}...`
    : selectedAttachment
      ? "Add a caption..."
      : "Write a comment...";

  const listBottomPadding = useMemo(() => {
    const composerPadding = selectedAttachment ? 360 : replyingTo ? 152 : 118;

    if (keyboardVisible) {
      return composerPadding + keyboardHeight;
    }

    return (
      composerPadding +
      (navigationBarInset > 0
        ? navigationBarInset + 8
        : Math.max(insets.bottom, 8))
    );
  }, [
    navigationBarInset,
    insets.bottom,
    keyboardHeight,
    keyboardVisible,
    replyingTo,
    selectedAttachment,
  ]);

  const goBackToPreviousScreen = useCallback(() => {
    if (hasExitedAfterDeleteRef.current) return;

    hasExitedAfterDeleteRef.current = true;
    Keyboard.dismiss();

    requestAnimationFrame(() => {
      if (navigation.canGoBack()) {
        navigation.goBack();
        return;
      }

      const parentNavigation = navigation.getParent?.();

      if (parentNavigation?.canGoBack()) {
        parentNavigation.goBack();
        return;
      }

      router.back();
    });
  }, [navigation, router]);

  const closeAlert = useCallback(() => {
    setAlertConfig(null);
  }, [setAlertConfig]);

  const handleDeletePostFromThread = useCallback(
    async (targetPostId: string) => {
      const deleted = await deletePost(targetPostId);

      if (deleted) {
        goBackToPreviousScreen();
      }
    },
    [deletePost, goBackToPreviousScreen],
  );

  const handleConfirmAlert = useCallback(async () => {
    const onConfirm = alertConfig?.onConfirm;

    if (!onConfirm) {
      closeAlert();
      return;
    }

    try {
      await onConfirm();
      closeAlert();
    } catch {
      // Keep modal open if the confirm action fails.
    }
  }, [alertConfig, closeAlert]);

  const scrollToBottom = useCallback((animated = true) => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated });
    });
  }, []);

  const closeAttachmentMenu = useCallback(() => {
    setAttachmentMenuVisible(false);
  }, []);

  const handleToggleAttachmentMenu = useCallback(() => {
    setAttachmentMenuVisible((current) => !current);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const handleStartReply = useCallback((comment: ForumComment) => {
    setReplyingTo(comment);
    setAttachmentMenuVisible(false);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const handleCancelReply = useCallback(() => {
    setReplyingTo(null);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const handlePostComment = useCallback(async () => {
    const trimmedComment = newComment.trim();

    if ((!trimmedComment && !selectedAttachment) || submitting) return;

    const submitted = replyingTo
      ? await postReply(replyingTo.id, trimmedComment, selectedAttachment)
      : await postComment(trimmedComment, selectedAttachment);

    if (!submitted) return;

    setNewComment("");
    setSelectedAttachment(null);
    setReplyingTo(null);
    setAttachmentMenuVisible(false);

    if (!replyingTo) {
      scrollToBottom();
    }

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [
    newComment,
    postComment,
    postReply,
    replyingTo,
    scrollToBottom,
    selectedAttachment,
    submitting,
  ]);

  const handlePickImage = useCallback(async () => {
    closeAttachmentMenu();

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setAlertConfig({
        title: "Permission Needed",
        message: "Allow photo library access to attach images or videos.",
        confirmText: "OK",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: false,
      quality: 0.9,
      videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
    });

    if (result.canceled || !result.assets?.[0]) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return;
    }

    const asset = result.assets[0];
    const isVideo = asset.type === "video";

    setSelectedAttachment({
      type: isVideo ? "video" : "image",
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
    });

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [closeAttachmentMenu, setAlertConfig]);

  const handleOpenGifPicker = useCallback(() => {
    closeAttachmentMenu();

    requestAnimationFrame(() => {
      setGifModalVisible(true);
    });
  }, [closeAttachmentMenu]);

  const handleCloseGifPicker = useCallback(() => {
    setGifModalVisible(false);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const handleGifSelected = useCallback((gifUrl: string) => {
    setSelectedAttachment({
      type: "gif",
      uri: gifUrl,
      fileName: "comment.gif",
      mimeType: "image/gif",
    });

    setGifModalVisible(false);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  const handleRemoveAttachment = useCallback(() => {
    setSelectedAttachment(null);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    let cancelled = false;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (
        replyingTo &&
        !comments.some((comment) => comment.id === replyingTo.id)
      ) {
        setReplyingTo(null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [comments, replyingTo]);

  const renderComment: ListRenderItem<ForumComment> = useCallback(
    ({ item, index }) => (
      <CommentItem
        comment={item}
        postId={postId ?? ""}
        isDark={isDark}
        currentUserId={currentUserId}
        editComment={editComment}
        deleteComment={deleteComment}
        onReply={handleStartReply}
        isLast={index === comments.length - 1}
      />
    ),
    [
      comments.length,
      currentUserId,
      deleteComment,
      editComment,
      handleStartReply,
      isDark,
      postId,
    ],
  );

  const renderEmptyComments = useCallback(() => {
    if (comments.length > 0) return null;

    return (
      <View style={global.emptyContainer}>
        <Ionicons
          name="chatbubble-ellipses-outline"
          size={34}
          color={isDark ? Colors.white : Colors.black}
        />

        <Text style={global.emptyTitle}>No comments yet</Text>

        <Text style={global.emptyText}>
          Start the conversation by writing the first comment.
        </Text>
      </View>
    );
  }, [
    isDark,
    comments.length,
    global.emptyContainer,
    global.emptyText,
    global.emptyTitle,
  ]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillChangeFrame" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      const nextKeyboardHeight = Math.max(0, windowHeight - keyboardTop);

      setKeyboardVisible(nextKeyboardHeight > 0);
      setKeyboardHeight(nextKeyboardHeight);

      Animated.timing(keyboardOffset, {
        toValue: nextKeyboardHeight,
        duration: Platform.OS === "ios" ? event.duration || 250 : 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    const hideSubscription = Keyboard.addListener(hideEvent, (event) => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);

      Animated.timing(keyboardOffset, {
        toValue: 0,
        duration: Platform.OS === "ios" ? event?.duration || 220 : 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [keyboardOffset, windowHeight]);

  useLayoutEffect(() => {
    navigation.setOptions({
      header: () => (
        <CustomHeader title="Comments" onBack={() => router.back()} />
      ),
    });
  }, [navigation, router]);

  if (!postId) {
    return (
      <View style={global.emptyContainer}>
        <Text style={global.errorText}>Invalid post ID</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={global.emptyContainer}>
        <CustomActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <FlatList
        ref={listRef}
        data={comments}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderComment}
        ListHeaderComponent={
          post ? (
            <PostItem
              item={post}
              isDark={isDark}
              currentUserId={currentUserId}
              deletePost={handleDeletePostFromThread}
              onBookmarkChange={updatePost}
              onImagePress={() => {}}
              disableCommentNavigation
            />
          ) : undefined
        }
        ListEmptyComponent={renderEmptyComments}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={closeAttachmentMenu}
        contentContainerStyle={navigationContentStyle([
          styles.commentsContent,
          { paddingBottom: listBottomPadding },
        ])}
        onContentSizeChange={() => {
          if (comments.length > 0 && !keyboardVisible && !replyingTo) {
            scrollToBottom(false);
          }
        }}
      />

      <Animated.View
        style={[
          styles.composerOuter,
          {
            bottom: keyboardVisible ? 0 : navigationBarInset,
            paddingBottom:
              keyboardVisible || navigationBarInset > 0
                ? 8
                : Math.max(insets.bottom, 8),
            transform: [
              {
                translateY: Animated.multiply(keyboardOffset, -1),
              },
            ],
          },
        ]}
      >
        {selectedAttachment && (
          <View style={styles.previewContainer}>
            {selectedAttachment.type === "video" ? (
              <View style={styles.previewVideoPlaceholder}>
                <Ionicons name="play-circle" size={48} color={Colors.white} />
              </View>
            ) : (
              <Image
                source={{ uri: selectedAttachment.uri }}
                style={styles.previewMedia}
                resizeMode="cover"
              />
            )}

            <View style={styles.previewBadge}>
              <Text style={styles.previewBadgeText}>
                {selectedAttachment.type === "gif"
                  ? "GIF"
                  : selectedAttachment.type === "video"
                    ? "Video"
                    : "Image"}
              </Text>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Remove comment attachment"
              onPress={handleRemoveAttachment}
              style={styles.previewCloseButton}
              activeOpacity={activeOpacity}
              hitSlop={8}
            >
              <Ionicons name="close-circle" size={22} color={Colors.white} />
            </TouchableOpacity>
          </View>
        )}

        {replyingTo && (
          <View style={styles.replyTargetContainer}>
            <Ionicons
              name="return-down-forward-outline"
              size={15}
              color={isDark ? Colors.dark.blue : Colors.light.blue}
            />

            <Text style={styles.replyTargetText} numberOfLines={1}>
              Replying to{" "}
              <Text style={styles.replyTargetUsername}>
                @{replyingTo.username}
              </Text>
            </Text>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Cancel reply to ${replyingTo.username}`}
              activeOpacity={activeOpacity}
              onPress={handleCancelReply}
              style={styles.replyCancelButton}
              hitSlop={8}
            >
              <Ionicons
                name="close"
                size={18}
                color={isDark ? Colors.white : Colors.black}
              />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.composer}>
          <View style={styles.attachmentAnchor}>
            <MessageAttachmentMenu
              visible={attachmentMenuVisible}
              isDark={isDark}
              onPickImage={handlePickImage}
              onOpenGifPicker={handleOpenGifPicker}
            />

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                attachmentMenuVisible
                  ? "Close attachment options"
                  : "Add comment attachment"
              }
              accessibilityState={{ expanded: attachmentMenuVisible }}
              activeOpacity={activeOpacity}
              onPress={handleToggleAttachmentMenu}
              style={[
                styles.attachmentButton,
                attachmentMenuVisible && styles.attachmentButtonActive,
              ]}
              hitSlop={8}
            >
              <Ionicons
                name={attachmentMenuVisible ? "close" : "add"}
                size={23}
                color={isDark ? Colors.white : Colors.black}
              />
            </TouchableOpacity>
          </View>

          <TextInput
            accessibilityLabel={composerPlaceholder}
            ref={inputRef}
            placeholder={composerPlaceholder}
            value={newComment}
            onChangeText={setNewComment}
            multiline
            maxLength={500}
            textAlignVertical="center"
            returnKeyType="send"
            submitBehavior="submit"
            blurOnSubmit={false}
            onSubmitEditing={handlePostComment}
            onPressIn={closeAttachmentMenu}
            onFocus={() => {
              requestAnimationFrame(() => {
                if (!replyingTo) {
                  scrollToBottom();
                }
              });
            }}
            style={styles.input}
            placeholderTextColor={isDark ? Colors.lightGray : Colors.darkGray}
          />

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: isSendDisabled }}
            accessibilityLabel="Send comment"
            activeOpacity={activeOpacity}
            onPress={handlePostComment}
            disabled={isSendDisabled}
            style={[
              styles.sendButton,
              isSendDisabled && styles.sendButtonDisabled,
            ]}
            hitSlop={8}
          >
            <Ionicons
              name="send"
              color={isDark ? Colors.black : Colors.white}
              size={18}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <GiphySearchModal
        visible={gifModalVisible}
        onClose={handleCloseGifPicker}
        onGifSelected={handleGifSelected}
        gifsCount={selectedAttachment?.type === "gif" ? 1 : 0}
      />

      <ConfirmModal
        visible={!!alertConfig}
        title={alertConfig?.title}
        message={alertConfig?.message}
        confirmText={alertConfig?.confirmText ?? "OK"}
        cancelText={alertConfig?.cancelText}
        showCancel={alertConfig?.showCancel ?? !!alertConfig?.cancelText}
        confirmDisabled={alertConfig?.confirmDisabled}
        variant={alertConfig?.variant ?? "default"}
        onCancel={closeAlert}
        onConfirm={handleConfirmAlert}
      />
    </View>
  );
}

const commentThreadStyles = (isDark: boolean) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: isDark ? Colors.black : Colors.white,
    },

    commentsContent: {
      flexGrow: 1,
      paddingTop: 8,
      backgroundColor: isDark ? Colors.black : Colors.white,
    },

    emptyCommentsContainer: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    emptyTitle: {
      marginTop: 12,
      fontFamily: Fonts.BOLD,
      fontSize: 18,
      color: isDark ? Colors.dark.text : Colors.light.text,
      textAlign: "center",
    },

    emptyText: {
      marginTop: 6,
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      lineHeight: 20,
      color: isDark ? Colors.lightGray : Colors.darkGray,
      textAlign: "center",
    },

    composerOuter: {
      position: "absolute",
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 20,
      paddingHorizontal: 12,
      paddingTop: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: isDark ? Colors.darkGray : Colors.lightGray,
      backgroundColor: isDark ? Colors.black : Colors.white,
      elevation: 20,
    },

    composer: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      minHeight: 50,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
      borderRadius: 24,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },

    replyTargetContainer: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      minHeight: 34,
      marginBottom: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
      borderRadius: 10,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
    },

    replyTargetText: {
      flex: 1,
      minWidth: 0,
      fontFamily: Fonts.REGULAR,
      fontSize: 13,
      lineHeight: 17,
      color: isDark ? Colors.lightGray : Colors.darkGray,
    },

    replyTargetUsername: {
      fontFamily: Fonts.BOLD,
      color: isDark ? Colors.dark.text : Colors.light.text,
    },

    replyCancelButton: {
      alignItems: "center",
      justifyContent: "center",
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: isDark ? Colors.black : Colors.white,
    },

    attachmentAnchor: {
      position: "relative",
      zIndex: 100,
      elevation: 100,
    },

    attachmentButton: {
      alignItems: "center",
      justifyContent: "center",
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "transparent",
    },

    attachmentButtonActive: {
      backgroundColor: isDark ? Colors.black : Colors.white,
    },

    previewContainer: {
      alignSelf: "center",
      width: 200,
      height: 200,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: isDark ? Colors.darkGray : Colors.lightGray,
      borderRadius: 14,
      backgroundColor: isDark
        ? Colors.dark.itemBackground
        : Colors.light.itemBackground,
      overflow: "hidden",
    },

    previewMedia: {
      width: "100%",
      height: "100%",
      backgroundColor: isDark ? Colors.darkGray : Colors.lightGray,
    },

    previewVideoPlaceholder: {
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      height: "100%",
      backgroundColor: "#111827",
    },

    previewBadge: {
      position: "absolute",
      top: 8,
      left: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: "#00000088",
    },

    previewBadgeText: {
      fontFamily: Fonts.BOLD,
      fontSize: 11,
      color: Colors.white,
    },

    previewCloseButton: {
      position: "absolute",
      top: 6,
      right: 6,
      borderRadius: 999,
      backgroundColor: "#00000088",
    },

    input: {
      flex: 1,
      minHeight: 38,
      maxHeight: 112,
      paddingTop: 8,
      paddingBottom: 8,
      fontFamily: Fonts.REGULAR,
      fontSize: 14,
      lineHeight: 19,
      color: isDark ? Colors.white : Colors.black,
    },

    sendButton: {
      alignItems: "center",
      justifyContent: "center",
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: isDark ? Colors.white : Colors.black,
    },

    sendButtonDisabled: {
      opacity: 0.35,
    },
  });
