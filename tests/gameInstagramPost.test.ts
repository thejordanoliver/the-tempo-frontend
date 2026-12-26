import assert from "node:assert/strict";
import test from "node:test";
import {
  mergeGameInstagramPosts,
  selectGameInstagramPosts,
} from "../hooks/NewsHooks/gameInstagramPost";
import type { InstagramPost } from "../types/instagram";
import { getInstagramEmbedUrl } from "../utils/instagramEmbed";

const kickoff = Date.parse("2026-12-01T20:00:00Z");
const chiefs = {
  id: 12,
  code: "KC",
  name: "Chiefs",
  fullName: "Kansas City Chiefs",
};
const patriots = {
  id: 17,
  code: "NE",
  name: "Patriots",
  fullName: "New England Patriots",
};

function post(
  id: string,
  caption: string | null,
  minutes: number,
): InstagramPost {
  return {
    id,
    caption,
    publishedAt: new Date(kickoff + minutes * 60_000).toISOString(),
    mediaType: "IMAGE",
    mediaUrl: null,
    thumbnailUrl: null,
    permalink: `https://www.instagram.com/p/${id}/`,
    children: [],
  };
}

test("orders matching posts newest first across accounts and removes duplicates", () => {
  const clip = post("clip", "Touchdown, Kansas City! #NEvsKC", 90);
  const result = selectGameInstagramPosts(
    [
      {
        username: "chiefs",
        teamId: chiefs.id,
        posts: [post("kickoff", "Ready to face the Patriots", -30), clip],
      },
      {
        username: "nfl",
        posts: [clip, post("intro", "Patriots at Chiefs tonight", -45)],
      },
      {
        username: "patriots",
        teamId: patriots.id,
        posts: [post("other", "Happy birthday!", -120)],
      },
    ],
    chiefs,
    patriots,
    kickoff,
  );

  assert.deepEqual(
    result.map(({ post }) => post.id),
    ["clip", "kickoff", "intro"],
  );
  assert.deepEqual(
    result.map(({ username }) => username),
    ["chiefs", "chiefs", "nfl"],
  );
});

test("recognizes both team names or a matchup code with or without a hashtag", () => {
  for (const caption of [
    "Patriots at Chiefs",
    "#KCvsNE!",
    "Touchdown highlight\n\nNEvsKC on ESPN/ABC\nStream on NFL+",
    "Watch KCvsNE tonight",
  ]) {
    const candidate = post("matchup", caption, 20);
    const result = selectGameInstagramPosts(
      [{ username: "nfl", posts: [candidate] }],
      chiefs,
      patriots,
      kickoff,
    );

    assert.equal(result[0]?.post, candidate);
  }
});

test("ignores old meetings, unrelated posts, and hashtags for a different game", () => {
  const result = selectGameInstagramPosts(
    [
      {
        username: "nfl",
        posts: [
          post("last-week", "Patriots at Chiefs", -7 * 24 * 60),
          post("next-week", "Patriots at Chiefs", 7 * 24 * 60),
          post("only-one-team", "Chiefs touchdown", 30),
          post("longer-tag", "#NEvsKC2", 30),
          post("longer-token", "NEvsKC_replay", 30),
          post("missing-caption", null, 30),
        ],
      },
    ],
    chiefs,
    patriots,
    kickoff,
  );

  assert.deepEqual(result, []);
});

test("includes timely game updates from matchup team accounts without an opponent name", () => {
  const result = selectGameInstagramPosts(
    [
      {
        username: "chiefs",
        teamId: chiefs.id,
        posts: [
          post("gameday", "#GameDay at home!", -8 * 60),
          post("touchdown", "TOUCHDOWN!", 22),
          post("birthday", "Happy birthday!", -120),
          post("old", "Final score", -24 * 60),
        ],
      },
      { username: "nfl", posts: [post("other-game", "Touchdown!", 20)] },
    ],
    chiefs,
    patriots,
    kickoff,
  );
  assert.deepEqual(
    result.map(({ post }) => post.id),
    ["touchdown", "gameday"],
  );
});

test("refreshes media for a repeated post and retains earlier results", () => {
  const previous = post("clip", "NEvsKC", 90);
  const refreshed = {
    ...previous,
    thumbnailUrl: "https://example.com/preview.jpg",
  };
  const earlier = post("kickoff", "NEvsKC", 0);
  const result = mergeGameInstagramPosts([
    { username: "nfl", post: refreshed },
    { username: "nfl", post: previous },
    { username: "nfl", post: earlier },
  ]);
  assert.deepEqual(
    result.map(({ post }) => post),
    [refreshed, earlier],
  );
});

test("builds a public embed only from a supported HTTPS Instagram permalink", () => {
  assert.equal(
    getInstagramEmbedUrl(
      "https://instagram.com/reel/game_clip-1/?igsh=example",
    ),
    "https://www.instagram.com/reel/game_clip-1/embed/",
  );
  assert.equal(
    getInstagramEmbedUrl("https://www.instagram.com/p/game_clip-1/"),
    "https://www.instagram.com/p/game_clip-1/embed/",
  );
  for (const url of [
    "https://www.instagram.com.example.com/reel/game_clip-1/",
    "https://www.instagram.com:8080/reel/game_clip-1/",
    "http://www.instagram.com/reel/game_clip-1/",
    "https://www.instagram.com/accounts/login/",
    "https://username@www.instagram.com/reel/game_clip-1/",
  ]) {
    assert.equal(getInstagramEmbedUrl(url), null);
  }
});

test("includes multiple nearby team posts alongside a single explicit match", () => {
  const result = selectGameInstagramPosts(
    [
      {
        username: "nfl",
        posts: [
          post("match", "Patriots at Chiefs", 20),
          post("other-game", "Game winner!", 25),
        ],
      },
      {
        username: "chiefs",
        teamId: chiefs.id,
        posts: [
          post("nearby", "What a night!", 15),
          post("another", "Our guys showing out", 10),
          post("too-early", "Around the league", -120),
        ],
      },
    ],
    chiefs,
    patriots,
    kickoff,
  );
  assert.deepEqual(
    result.map(({ post }) => post.id),
    ["match", "nearby", "another"],
  );
});
