import type { ForumPost } from "types/forum";
import { create } from "zustand";

type ForumPostEdit = Pick<ForumPost, "text" | "edited_at">;

export const useForumPostEdits = create<Record<string, ForumPostEdit>>(
  () => ({}),
);

function getEditTime(editedAt: ForumPost["edited_at"]) {
  return editedAt ? Date.parse(editedAt) : 0;
}

export function recordForumPostEdit(post: ForumPost) {
  useForumPostEdits.setState((edits) => {
    const previous = edits[post.id];
    if (
      previous &&
      getEditTime(previous.edited_at) > getEditTime(post.edited_at)
    ) {
      return edits;
    }
    return { [post.id]: { text: post.text, edited_at: post.edited_at } };
  });
}

export function applyForumPostEdit(post: ForumPost, edit?: ForumPostEdit) {
  if (!edit) return post;
  if (
    post.edited_at &&
    getEditTime(post.edited_at) >= getEditTime(edit.edited_at)
  ) {
    return post;
  }
  return { ...post, ...edit };
}
