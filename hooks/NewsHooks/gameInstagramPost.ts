import type { InstagramPost, InstagramResponse } from "types/instagram";
import type { Team } from "types/team";

type MatchupTeam = Pick<Team, "id" | "code" | "name" | "fullName">;

export type GameInstagramFeed = InstagramResponse & { teamId?: number };

export type GameInstagramPost = Pick<
  GameInstagramFeed,
  "username" | "teamId" | "profilePictureUrl"
> & {
  post: InstagramPost;
};

const HOUR = 60 * 60 * 1000;
const MAX_GAME_POSTS = 25;

export function mergeGameInstagramPosts(posts: GameInstagramPost[]) {
  const unique = new Map<string, GameInstagramPost>();
  for (const item of posts) {
    if (!unique.has(item.post.id)) unique.set(item.post.id, item);
  }
  return Array.from(unique.values())
    .sort(
      (a, b) => Date.parse(b.post.publishedAt) - Date.parse(a.post.publishedAt),
    )
    .slice(0, MAX_GAME_POSTS);
}

function words(value: string) {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
}

function mentionsTeam(caption: string, team: MatchupTeam) {
  return [team.name, team.fullName].some((name) =>
    caption.includes(words(name)),
  );
}

export function selectGameInstagramPosts(
  feeds: GameInstagramFeed[],
  home: MatchupTeam,
  away: MatchupTeam,
  kickoff: number,
): GameInstagramPost[] {
  const matchupCodes = [
    `${away.code}vs${home.code}`.toLowerCase(),
    `${home.code}vs${away.code}`.toLowerCase(),
  ];
  const matches: GameInstagramPost[] = [];
  const nearbyTeamPosts: GameInstagramPost[] = [];

  for (const { username, teamId, profilePictureUrl, posts } of feeds) {
    for (const post of posts) {
      const time = Date.parse(post.publishedAt);
      // The feeds include unrelated posts and older meetings between the same teams.
      const isTeamFeed = teamId === home.id || teamId === away.id;
      const lookbackHours = isTeamFeed ? 12 : 3;
      if (
        !(time >= kickoff - lookbackHours * HOUR && time <= kickoff + 12 * HOUR)
      ) {
        continue;
      }

      const caption = post.caption ?? "";
      const captionWords = words(caption);
      // Broadcast lines use the matchup code with or without a hashtag.
      const captionTokens: string[] =
        caption.toLowerCase().match(/[a-z0-9_]+/g) ?? [];
      const matchesHome =
        teamId === home.id || mentionsTeam(captionWords, home);
      const matchesAway =
        teamId === away.id || mentionsTeam(captionWords, away);
      // Team accounts often post updates without naming their opponent.
      const hasGameUpdate =
        /\b(?:game ?day|kickoff|kick off|touchdown|halftime|final score|end of (?:the )?(?:first|second|third|fourth) quarter)\b/.test(
          captionWords,
        );
      const item = { username, teamId, profilePictureUrl, post };
      if (
        (isTeamFeed && hasGameUpdate) ||
        matchupCodes.some((code) => captionTokens.includes(code)) ||
        (matchesHome && matchesAway)
      ) {
        matches.push(item);
      } else if (
        isTeamFeed &&
        time >= kickoff - HOUR &&
        time <= kickoff + 5 * HOUR
      ) {
        nearbyTeamPosts.push(item);
      }
    }
  }

  // Keep explicit matches when the same post is also present in another feed.
  return mergeGameInstagramPosts([...matches, ...nearbyTeamPosts]);
}
