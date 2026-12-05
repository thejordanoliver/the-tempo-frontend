import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { getForumPost, updateForumPostText } from "services/forumApi";
import { recordForumPostEdit } from "store/forumPostEdits";
import { getErrorMessage } from "utils/common/getErrorMessage";

export function useEditPost(postId: string) {
  const [originalText, setOriginalText] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const requestRef = useRef<AbortController | null>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    requestRef.current = request;

    void Promise.all([
      getForumPost(postId, request.signal),
      AsyncStorage.getItem("userId"),
    ])
      .then(([post, userId]) => {
        if (request.signal.aborted) return;
        if (!post) throw new Error("Post not found.");
        if (!userId || String(post.user_id) !== userId) {
          throw new Error("Only the author can edit this post.");
        }

        const postText = post.text ?? "";
        setOriginalText(postText);
        setText(postText);
      })
      .catch((error: unknown) => {
        if (!request.signal.aborted) {
          setLoadError(getErrorMessage(error, "Could not load the post."));
        }
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });

    return () => request.abort();
  }, [loadAttempt, postId]);

  const nextText = text.trim();
  const canSave =
    !loading &&
    !loadError &&
    !saving &&
    !!nextText &&
    nextText !== originalText.trim();

  const save = async () => {
    const request = requestRef.current;
    if (!canSave || savingRef.current || !request || request.signal.aborted) {
      return false;
    }

    savingRef.current = true;
    setSaving(true);
    setSaveError(null);

    try {
      const post = await updateForumPostText(postId, nextText, request.signal);
      if (request.signal.aborted) return false;
      recordForumPostEdit(post);
      setOriginalText(post.text);
      setText(post.text);
      return true;
    } catch (error) {
      if (!request.signal.aborted) {
        setSaveError(
          getErrorMessage(
            error,
            "Could not save your changes. Please try again.",
          ),
        );
      }
      return false;
    } finally {
      savingRef.current = false;
      if (!request.signal.aborted) setSaving(false);
    }
  };

  const retry = () => {
    setLoading(true);
    setLoadError(null);
    setLoadAttempt((attempt) => attempt + 1);
  };

  return {
    text,
    setText,
    loading,
    loadError,
    retry,
    saving,
    saveError,
    canSave,
    save,
  };
}
