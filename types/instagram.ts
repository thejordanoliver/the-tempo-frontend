export type InstagramMediaType = "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";

export interface InstagramMedia {
  id: string;
  mediaType: InstagramMediaType;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
}

export interface InstagramPost extends InstagramMedia {
  caption: string | null;
  permalink: string;
  publishedAt: string;
  children: InstagramMedia[];
}

export interface InstagramResponse {
  username: string;
  profilePictureUrl?: string | null;
  posts: InstagramPost[];
}

export interface UseInstagramResult {
  username: string | null;
  profilePictureUrl: string | null;
  posts: InstagramPost[];
  count: number;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export interface InstagramVideoSelection {
  url: string;
  permalink: string;
}
