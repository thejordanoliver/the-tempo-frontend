import { isAxiosError } from "axios";
import type {
  ForumBookmarkMutationResponse,
  ForumLikeMutationResponse,
  ForumPollResponse,
  ForumPost,
  ForumPostResponse,
  ForumPostUpdateResponse,
  ForumShareMutationResponse,
} from "types/forum";
import { apiClient } from "utils/apiClient";
import { notifyForumBookmarksChanged } from "services/forumBookmarkUpdates";

const postPath = (postId: string) =>
  `/api/forum/post/${encodeURIComponent(postId)}`;

export async function getForumPost(postId: string, signal?: AbortSignal) {
  const response = await apiClient.get<ForumPostResponse>(postPath(postId), {
    signal,
  });
  return response.data.post ?? null;
}

export async function updateForumPostText(
  postId: string,
  text: string,
  signal?: AbortSignal,
) {
  const { data } = await apiClient.patch<ForumPostUpdateResponse>(
    postPath(postId),
    { text },
    { signal },
  );
  if (!data?.post)
    throw new Error("Could not confirm that the post was saved.");
  return data.post;
}

export async function getPostPoll(postId: string, signal?: AbortSignal) {
  const response = await apiClient.get<ForumPollResponse>(
    `${postPath(postId)}/poll`,
    { signal },
  );
  return response.data.poll ?? null;
}

// Hydrate standalone posts. Feed responses include poll data directly.
export async function loadPostPolls<T extends ForumPost>(
  posts: T[],
): Promise<T[]> {
  return Promise.all(
    posts.map(async (post) => {
      if (post.poll !== undefined) return post;
      try {
        return { ...post, poll: await getPostPoll(post.id) };
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          return { ...post, poll: null };
        }
        // Keep the post available and allow its poll hook to retry transient failures.
        return post;
      }
    }),
  );
}

export async function voteOnPostPoll(postId: string, optionId: number) {
  await apiClient.post(`${postPath(postId)}/poll/vote`, { optionId });
}

export async function setPostLike(postId: string, like: boolean) {
  const response = await apiClient.patch<
    ForumLikeMutationResponse<Partial<ForumPost>>
  >(`${postPath(postId)}/like`, { like });
  return response.data;
}

export async function setPostBookmark(postId: string, bookmark: boolean) {
  const response = await apiClient.patch<
    ForumBookmarkMutationResponse<Partial<ForumPost>>
  >(`${postPath(postId)}/bookmark`, { bookmark });
  notifyForumBookmarksChanged();
  return response.data;
}

export async function sharePost(postId: string) {
  const response = await apiClient.post<
    ForumShareMutationResponse<Partial<ForumPost>>
  >(`${postPath(postId)}/share`);
  return response.data;
}
