// components/Forum/PostItem.tsx
import ConfirmModal from "components/ConfirmModal";
import { useScopedRouter } from "hooks/useScopedRouter";
import { memo, useState } from "react";
import { View } from "react-native";
import { applyForumPostEdit, useForumPostEdits } from "store/forumPostEdits";
import { PostItemStyles } from "styles/ForumStyles/PostItemStyles";
import type { ForumPostItemProps } from "types/forum";
import { Interactions } from "./Interactions";
import { PostContent } from "./PostContent";
import { UserHeader } from "./UserHeader";

export const PostItem = memo(function PostItem({
  item: originalPost,
  isDark,
  currentUserId,
  deletePost,
  onBookmarkChange,
  disableCommentNavigation,
}: ForumPostItemProps) {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [hidden, setHidden] = useState(false);

  const styles = PostItemStyles(isDark);
  const router = useScopedRouter();
  const edit = useForumPostEdits((edits) => edits[originalPost.id]);
  const item = applyForumPostEdit(originalPost, edit);

  const handleStartEdit = () => {
    router.push({
      pathname: "/post/[postId]/edit",
      params: { postId: item.id },
    });
  };

  /* -------------------------------------------------------------------------- */
  /*                                   Delete                                   */
  /* -------------------------------------------------------------------------- */

  const handleDeleteRequest = () => {
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = () => {
    deletePost(item.id);
    setShowDeleteModal(false);
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
  };

  /* -------------------------------------------------------------------------- */
  /*                                   Render                                   */
  /* -------------------------------------------------------------------------- */

  if (hidden) return null;

  return (
    <View style={styles.container}>
      <View style={styles.postContainer}>
        {/* User Header */}
        <UserHeader
          item={item}
          isDark={isDark}
          currentUserId={currentUserId}
          onEdit={handleStartEdit}
          onDelete={handleDeleteRequest}
          onBlocked={() => setHidden(true)}
        />

        {/* Post Body */}
        <PostContent
          item={item}
          isDark={isDark}
          currentUserId={currentUserId}
          showFullText={disableCommentNavigation}
        />

        {/* Footer */}
        <View style={styles.postFooter}>
          <Interactions
            item={item}
            isDark={isDark}
            currentUserId={currentUserId}
            onBookmarkChange={onBookmarkChange}
            disableCommentNavigation={disableCommentNavigation}
          />
        </View>
      </View>

      {/* Delete Confirmation */}
      <ConfirmModal
        title="Delete Post"
        message="This action can't be undone. The post and its replies will be permanently deleted."
        visible={showDeleteModal}
        onCancel={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </View>
  );
});
