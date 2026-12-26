import { getUserProfileParams } from "../navigation/userProfileNavigation";
import type { AppNotification } from "@/types/notifications";

const dataString = (notification: AppNotification, key: string) => {
  const value = notification.data?.[key];
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : null;
};

const SAFE_LEAGUE_CODE = /^[a-z0-9][a-z0-9._-]*$/;

export const getNotificationLeague = (
  notification: AppNotification,
): string | null => {
  const league = dataString(notification, "league")?.trim().toLowerCase();

  return league && SAFE_LEAGUE_CODE.test(league) ? league : null;
};

export const getNotificationLeagueLabel = (
  notification: AppNotification,
): string | null => getNotificationLeague(notification)?.toUpperCase() ?? null;

export const shouldShowNotificationActorProfileImage = (
  notification: AppNotification,
): boolean =>
  notification.type === "new_follower" ||
  notification.type === "post_like" ||
  notification.type === "post_comment" ||
  notification.type === "comment_reply" ||
  notification.type === "message";

export const getNotificationActorProfileImage = (
  notification: AppNotification,
): string | null => {
  if (!shouldShowNotificationActorProfileImage(notification)) return null;

  const profileImage =
    dataString(notification, "profileImage") ??
    dataString(notification, "profile_image");

  return profileImage?.trim() || null;
};

/** The single navigation policy used by both inbox rows and foreground banners. */
export const getNotificationCenterHref = (
  notification: AppNotification,
): string | null => {
  switch (notification.type) {
    case "post_like":
    case "post_comment":
    case "comment_reply": {
      const postId = dataString(notification, "postId");
      return postId ? `/post/${encodeURIComponent(postId)}` : null;
    }

    case "message": {
      const conversationId = dataString(notification, "conversationId");
      return conversationId
        ? `/messages/${encodeURIComponent(conversationId)}`
        : "/messages";
    }

    case "new_follower": {
      const userId =
        dataString(notification, "userId") ??
        (notification.actorUserId ? String(notification.actorUserId) : null);
      if (!userId) return "/profile";
      const params = getUserProfileParams(userId, {
        ...notification.data,
        followers_count:
          typeof notification.data.followers_count === "number"
            ? notification.data.followers_count
            : undefined,
        following_count:
          typeof notification.data.following_count === "number"
            ? notification.data.following_count
            : undefined,
      });
      const query = new URLSearchParams(
        Object.entries(params).filter(([key]) => key !== "id"),
      ).toString();
      return `/user/${encodeURIComponent(userId)}${query ? `?${query}` : ""}`;
    }

    case "badge":
      return "/profile";

    case "recruit_commitment": {
      const league = getNotificationLeague(notification);
      if (league !== "cfb" && league !== "mcbb") return null;
      const recruitId =
        dataString(notification, "recruitId") ?? notification.entityId;
      if (recruitId && /^[1-9]\d*$/.test(recruitId))
        return `/recruit/${recruitId}?league=${league}`;
      const teamId = dataString(notification, "teamId");
      const sport = league === "cfb" ? "football" : "basketball";
      return teamId && /^[1-9]\d*$/.test(teamId)
        ? `/team/${sport}/${teamId}?league=${league}`
        : null;
    }

    case "game_starting":
    case "game_touchdown":
    case "game_quarter_end":
    case "game_halftime":
    case "game_close":
    case "game_final": {
      const gameId =
        dataString(notification, "gameId") ?? notification.entityId;
      const sport = dataString(notification, "sport");
      if (!gameId || !sport) return null;

      const gameHref = `/game/${encodeURIComponent(sport)}/${encodeURIComponent(gameId)}`;
      const league = getNotificationLeague(notification);

      return league
        ? `${gameHref}?league=${encodeURIComponent(league)}`
        : gameHref;
    }

    default:
      return null;
  }
};
