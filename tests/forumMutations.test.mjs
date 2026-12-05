import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";
import {
  applyForumPostEdit,
  recordForumPostEdit,
  useForumPostEdits,
} from "../store/forumPostEdits.ts";

const defer = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
const flush = () => new Promise((resolve) => setImmediate(resolve));

// Execute the actual hooks with injected platform dependencies and explicit
// render/effect lifecycles so async races can be tested without a native device.
function hookHarness(file, exportName, dependencies) {
  let cursor = 0,
    effects = [];
  const slots = [];
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots))
        slots[index] = typeof initial === "function" ? initial() : initial;
      return [
        slots[index],
        (next) => {
          slots[index] = typeof next === "function" ? next(slots[index]) : next;
        },
      ];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: initial };
      return slots[index];
    },
    useCallback(callback) {
      return callback;
    },
    useMemo(factory) {
      return factory();
    },
    useEffect(callback, deps) {
      const index = cursor++,
        previous = slots[index];
      if (
        !previous ||
        deps.some((value, i) => !Object.is(value, previous.deps[i]))
      ) {
        effects.push(() => {
          previous?.cleanup?.();
          slots[index] = { deps, cleanup: callback() };
        });
      }
    },
  };
  react.useLayoutEffect = react.useEffect;
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  vm.runInNewContext(source, {
    exports,
    require: (name) => (name === "react" ? react : dependencies[name]),
    AbortController,
    console: { error() {}, warn() {} },
    __DEV__: false,
  });
  return {
    render(...args) {
      cursor = 0;
      const result = exports[exportName](...args);
      const pending = effects;
      effects = [];
      pending.forEach((effect) => effect());
      return result;
    },
    unmount() {
      slots.forEach((slot) => slot?.cleanup?.());
    },
  };
}

function forumFeedHarness(get, loadPostPolls = async (posts) => posts) {
  const hook = hookHarness("hooks/ForumHooks/useForum.ts", "useForum", {
    "@react-native-async-storage/async-storage": { getItem: async () => null },
    "@/hooks/ForumHooks/useBadgeNotifications": {
      useBadgeNotifications: () => ({ requestBadgeDataRefresh() {} }),
    },
    "services/forumApi": { loadPostPolls },
    "utils/apiClient": { apiClient: { get } },
  });

  return (options = { league: "nba" }) => hook.render(options);
}

test("a failed reply report stays open for retry and duplicate presses submit only once", async () => {
  const first = defer();
  const submissions = [];
  const hook = hookHarness("hooks/useSafetyActions.ts", "useSafetyActions", {
    "services/usersApi": {
      reportContent: (...args) => {
        submissions.push(args);
        return submissions.length === 1 ? first.promise : Promise.resolve();
      },
    },
    "utils/common/getErrorMessage": {
      getErrorMessage: (_error, fallback) => fallback,
    },
  });
  const render = () =>
    hook.render({
      userId: 4,
      targetType: "forum_comment",
      targetId: 13,
      reportSubject: "reply",
    });
  render().open();
  render().modalProps.onChooseReport();
  const { onSubmitReport } = render().modalProps;
  const pending = onSubmitReport("harassment", "Repeated replies");
  await onSubmitReport("harassment", "Repeated replies");
  assert.equal(render().pending, true);
  assert.equal(submissions.length, 1);
  first.reject(new Error("offline"));
  await pending;

  const failed = render().modalProps;
  assert.equal(failed.step, "report");
  assert.equal(failed.visible, true);
  assert.match(failed.reportError, /Could not submit/);
  await failed.onSubmitReport("harassment", "Repeated replies");
  assert.deepEqual(submissions, [
    ["forum_comment", 13, "harassment", "Repeated replies"],
    ["forum_comment", 13, "harassment", "Repeated replies"],
  ]);
  const sent = render().modalProps;
  assert.equal(sent.step, "status");
  assert.equal(sent.statusTitle, "Report received");
});

function forumPage(posts, totalPages) {
  return { data: { posts, pagination: { totalPages } } };
}

test("forum pagination coalesces scroll events and skips overlapping posts", async () => {
  const secondPage = defer();
  const pages = [];
  const render = forumFeedHarness((_url, { params: { page } }) => {
    pages.push(page);
    if (page === 2) return secondPage.promise;
    return Promise.resolve(forumPage([{ id: 1, text: "Original" }], 2));
  });
  await render().fetchPosts();

  const { loadMore } = render();
  loadMore();
  loadMore();
  assert.deepEqual(pages, [1, 2]);

  const posts = [
    { id: "1", text: "Overlapping post" },
    { id: 2, text: "New post" },
    { id: "2", text: "Duplicate within the page" },
  ];
  secondPage.resolve(forumPage(posts, 2));
  await flush();
  render().loadMore();
  assert.deepEqual(pages, [1, 2]);

  loadMore();
  assert.deepEqual(pages, [1, 2]);
  const result = render();
  assert.equal(result.hasMore, false);
  assert.deepEqual(Array.from(result.posts), [
    { id: 1, text: "Original" },
    { id: 2, text: "New post" },
  ]);
});

test("forum pagination can retry a failed page", async () => {
  const pages = [];
  const render = forumFeedHarness(async (_url, { params: { page } }) => {
    pages.push(page);
    if (pages.length === 2) throw new Error("offline");
    return forumPage([{ id: page }], 3);
  });
  await render().fetchPosts();
  render().loadMore();
  await flush();
  assert.equal(render().error, "offline");
  assert.equal(render().hasMore, true);

  render().loadMore();
  await flush();
  assert.equal(render().error, null);
  render().loadMore();
  await flush();
  assert.deepEqual(pages, [1, 2, 2, 3]);
  assert.deepEqual(
    Array.from(render().posts, (post) => post.id),
    [1, 2, 3],
  );
});

test("refresh supersedes pending forum pagination", async () => {
  const stalePage = defer();
  const refreshPage = defer();
  const pages = [];
  const render = forumFeedHarness((_url, { params: { page } }) => {
    pages.push(page);
    if (pages.length === 1) return Promise.resolve(forumPage([{ id: 1 }], 2));
    if (page === 1) return refreshPage.promise;
    return stalePage.promise;
  });
  await render().fetchPosts();
  render().loadMore();
  render().refresh();
  render().loadMore();
  assert.deepEqual(pages, [1, 2, 1]);

  refreshPage.resolve(forumPage([{ id: 3 }], 2));
  await flush();
  stalePage.resolve(forumPage([{ id: 2 }], 2));
  await flush();
  const result = render();
  assert.equal(result.hasMore, true);
  assert.deepEqual(
    Array.from(result.posts, (post) => post.id),
    [3],
  );
});

test("switching teams hides the previous feed and cancels its pending page", async () => {
  const stalePage = defer();
  const requests = [];
  const render = forumFeedHarness((url, { params: { page }, signal }) => {
    requests.push({ url, page, signal });
    if (page === 2) return stalePage.promise;
    return Promise.resolve(forumPage([{ id: url.endsWith("/1") ? 1 : 3 }], 2));
  });
  const firstTeam = { league: "nba", teamId: "1" };
  const secondTeam = { league: "nba", teamId: "2" };
  await render(firstTeam).fetchPosts();
  const previousFeed = render(firstTeam);
  assert.equal(previousFeed.posts[0].id, 1);
  previousFeed.loadMore();

  const newFeed = render(secondTeam);
  assert.deepEqual(Array.from(newFeed.posts), []);
  assert.equal(newFeed.loading, true);
  assert.equal(newFeed.hasMore, false);
  assert.equal(requests[1].signal.aborted, true);
  stalePage.resolve(forumPage([{ id: 2 }], 2));
  await flush();

  assert.deepEqual(Array.from(render(secondTeam).posts), []);
  await previousFeed.fetchPosts();
  previousFeed.loadMore();
  render(secondTeam).loadMore();
  assert.equal(requests.length, 2);

  await render(secondTeam).fetchPosts();
  assert.equal(requests[2].url, "/api/forum/team/nba/2");
  assert.equal(requests[2].page, 1);
  assert.equal(render(secondTeam).posts[0].id, 3);
});

test("an older forum error is ignored after changing leagues", async () => {
  const oldRequest = defer();
  const activeRequest = defer();
  const render = forumFeedHarness((url) =>
    url.endsWith("/nba") ? oldRequest.promise : activeRequest.promise,
  );
  const oldFetch = render().fetchPosts();
  const activeLeague = { league: "wnba" };
  render(activeLeague);
  oldRequest.reject(new Error("old forum error"));
  await oldFetch;
  assert.equal(render(activeLeague).error, null);
  assert.equal(render(activeLeague).loading, true);

  const activeFetch = render(activeLeague).fetchPosts();
  assert.equal(render(activeLeague).loading, true);
  activeRequest.resolve(forumPage([{ id: 2 }], 1));
  await activeFetch;
  const result = render(activeLeague);
  assert.equal(result.error, null);
  assert.equal(result.loading, false);
  assert.equal(result.posts[0].id, 2);
});

test("forum posts render without waiting for separate poll requests", async () => {
  const stalledPolls = defer();
  let pollRequests = 0;
  const posts = [
    { id: "legacy" },
    { id: "plain", poll: null },
    { id: "poll", poll },
  ];
  const render = forumFeedHarness(
    async () => forumPage(posts, 1),
    () => {
      pollRequests++;
      return stalledPolls.promise;
    },
  );

  const fetch = render().fetchPosts();
  await flush();
  let result;
  try {
    result = render();
    assert.equal(result.loading, false);
    assert.deepEqual(Array.from(result.posts), posts);
    assert.equal(pollRequests, 0);
  } finally {
    stalledPolls.resolve(posts);
    await fetch;
  }
});

const poll = {
  question: "Winner?",
  expires_at: null,
  options: [
    { id: 1, text: "Home", vote_count: 3, voted_by_current_user: false },
  ],
};

function editPostHarness(patch, userId = "42") {
  const isAxiosError = (error) => !!error?.response;
  const errorMessage = hookHarness(
    "utils/common/getErrorMessage.ts",
    "getErrorMessage",
    {
      axios: { isAxiosError },
    },
  );
  const update = hookHarness("services/forumApi.ts", "updateForumPostText", {
    axios: { isAxiosError },
    "services/forumBookmarkUpdates": {},
    "utils/apiClient": { apiClient: { patch } },
  });

  return hookHarness("hooks/ForumHooks/useEditPost.ts", "useEditPost", {
    "@react-native-async-storage/async-storage": {
      getItem: async () => userId,
    },
    "services/forumApi": {
      getForumPost: async () => ({
        id: "post-1",
        text: "Original",
        user_id: 42,
      }),
      updateForumPostText: update.render,
    },
    "utils/common/getErrorMessage": { getErrorMessage: errorMessage.render },
    "store/forumPostEdits": { recordForumPostEdit },
  });
}

test("post editing preserves the draft after a rejected save and can retry", async () => {
  const firstSave = defer();
  const requests = [];
  const hook = editPostHarness((url, body) => {
    requests.push({ url, body: { ...body } });
    return requests.length === 1
      ? firstSave.promise
      : Promise.resolve({ data: { post: { id: "post-1", text: body.text } } });
  });
  assert.equal(hook.render("post-1").loading, true);
  await flush();
  const loaded = hook.render("post-1");
  assert.equal(loaded.text, "Original");
  assert.equal(await loaded.save(), false);
  loaded.setText("  Edited post  ");

  const editor = hook.render("post-1");
  const pending = editor.save();
  assert.equal(await editor.save(), false);
  assert.equal(hook.render("post-1").saving, true);
  assert.equal(requests.length, 1);
  firstSave.reject({ response: { data: { error: "Try saving again." } } });
  assert.equal(await pending, false);

  const failed = hook.render("post-1");
  assert.equal(failed.text, "  Edited post  ");
  assert.equal(failed.saveError, "Try saving again.");
  assert.equal(await failed.save(), true);
  assert.deepEqual(requests, [
    { url: "/api/forum/post/post-1", body: { text: "Edited post" } },
    { url: "/api/forum/post/post-1", body: { text: "Edited post" } },
  ]);
});

test("post editing blocks a non-author and requires a confirmed update", async () => {
  const otherUser = editPostHarness(
    () => assert.fail("Unexpected update"),
    "7",
  );
  otherUser.render("post-1");
  await flush();
  const denied = otherUser.render("post-1");
  assert.equal(denied.loadError, "Only the author can edit this post.");
  assert.equal(denied.canSave, false);

  const author = editPostHarness(async () => ({ data: {} }));
  author.render("post-1");
  await flush();
  author.render("post-1").setText("Edited post");
  assert.equal(await author.render("post-1").save(), false);
  assert.equal(
    author.render("post-1").saveError,
    "Could not confirm that the post was saved.",
  );
});

test("post cards keep a saved edit through older feed responses", () => {
  const original = { id: "pending-post", text: "Original", likes: 4 };
  const older = { text: "Previous edit", edited_at: "2026-11-30T10:00:00Z" };
  const saved = { text: "Saved edit", edited_at: "2026-11-30T11:00:00Z" };

  recordForumPostEdit({ ...original, ...saved, likes: 9 });
  recordForumPostEdit({ ...original, ...older });
  const edit = useForumPostEdits.getState()[original.id];
  assert.deepEqual(applyForumPostEdit(original, edit), {
    ...original,
    ...saved,
  });
  assert.deepEqual(applyForumPostEdit({ ...original, ...older }, edit), {
    ...original,
    ...saved,
  });

  const latest = {
    ...original,
    text: "Newer edit",
    edited_at: "2026-11-30T12:00:00Z",
  };
  assert.equal(applyForumPostEdit(latest, edit), latest);
});

function sharedPreviewHarness(getForumPost) {
  return hookHarness(
    "hooks/ForumHooks/useSharedForumPostPreview.ts",
    "useSharedForumPostPreview",
    {
      "services/forumApi": { getForumPost },
      "utils/forums/forumPostShare": {
        getForumPostPreviewText: (text) => `preview:${text}`,
        getSharedForumPostFallback: () => ({
          username: "original",
          text: "Original message",
        }),
      },
    },
  );
}

test("shared post previews load the original author and first available post image", async () => {
  const hook = sharedPreviewHarness(async () => ({
    username: "author",
    text: "Post\n\nbody",
    profile_image: "https://example.com/avatar.jpg",
    images: [
      "",
      "https://example.com/post.jpg",
      "https://example.com/second.jpg",
    ],
  }));
  assert.equal(hook.render("post-1", "message").username, "original");
  await flush();
  const preview = hook.render("post-1", "message");
  assert.equal(preview.username, "author");
  assert.equal(preview.text, "preview:Post body");
  assert.equal(preview.profileImage, "https://example.com/avatar.jpg");
  assert.equal(preview.image, "https://example.com/post.jpg");
});

test("shared post previews keep message content when the post is unavailable", async () => {
  for (const load of [
    async () => null,
    async () => {
      throw new Error("offline");
    },
  ]) {
    const hook = sharedPreviewHarness(load);
    hook.render("post-1", "message");
    await flush();
    const preview = hook.render("post-1", "message");
    assert.equal(preview.username, "original");
    assert.equal(preview.text, "Original message");
    assert.equal(preview.image, null);
    assert.equal(preview.profileImage, null);
  }
});

test("shared post previews cancel obsolete requests and ignore their responses", async () => {
  const old = defer();
  let oldSignal;
  const hook = sharedPreviewHarness((id, signal) => {
    if (id === "old") {
      oldSignal = signal;
      return old.promise;
    }
    return Promise.resolve({ username: "new", text: "", images: [] });
  });
  hook.render("old", "message");
  hook.render("new", "message");
  assert.equal(oldSignal.aborted, true);
  await flush();
  old.resolve({ username: "old", text: "Old body", images: ["old.jpg"] });
  await flush();
  const preview = hook.render("new", "message");
  assert.equal(preview.username, "new");
  assert.equal(preview.text, "preview:");
  assert.equal(preview.image, null);
  hook.unmount();
});

test("a poll object or explicit null from the feed skips the poll request", async () => {
  let fetches = 0;
  const hook = hookHarness("hooks/ForumHooks/useForumPoll.ts", "useForumPoll", {
    "services/forumApi": {
      getPostPoll: async () => {
        fetches++;
        return poll;
      },
    },
  });
  assert.equal(hook.render("has-poll", poll).poll, poll);
  assert.equal(hook.render("no-poll", null).poll, null);
  await flush();
  assert.equal(hook.render("no-poll", null).loading, false);
  assert.equal(fetches, 0);
});

test("a successful poll vote survives a failed reconciliation fetch", async () => {
  let fetches = 0,
    votes = 0;
  const vote = defer();
  const hook = hookHarness("hooks/ForumHooks/useForumPoll.ts", "useForumPoll", {
    "services/forumApi": {
      getPostPoll: async () => {
        if (++fetches > 1) throw new Error("offline");
        return poll;
      },
      voteOnPostPoll: () => {
        votes++;
        return vote.promise;
      },
    },
  });
  hook.render("post-1");
  await flush();
  const ready = hook.render("post-1");
  const first = ready.handleVote(1);
  await ready.handleVote(1);
  assert.equal(votes, 1);
  vote.resolve();
  await first;
  const accepted = hook.render("post-1");
  assert.equal(accepted.hasVoted, true);
  assert.equal(accepted.totalVotes, 4);
  assert.equal(accepted.voting, false);
});

test("a rejected poll vote rolls back the optimistic selection and count", async () => {
  const hook = hookHarness("hooks/ForumHooks/useForumPoll.ts", "useForumPoll", {
    "services/forumApi": {
      getPostPoll: async () => poll,
      voteOnPostPoll: async () => {
        throw new Error("rejected");
      },
    },
  });
  hook.render("post-1");
  await flush();
  await hook.render("post-1").handleVote(1);
  const result = hook.render("post-1");
  assert.equal(result.hasVoted, false);
  assert.equal(result.totalVotes, 3);
  assert.equal(result.voting, false);
});

test("an older poll fetch cannot populate another post", async () => {
  const old = defer();
  const hook = hookHarness("hooks/ForumHooks/useForumPoll.ts", "useForumPoll", {
    "services/forumApi": {
      getPostPoll: (id) =>
        id === "old"
          ? old.promise
          : Promise.resolve({ ...poll, question: "New" }),
    },
  });
  hook.render("old");
  hook.render("new");
  await flush();
  old.resolve(poll);
  await flush();
  assert.equal(hook.render("new").poll.question, "New");
});

test("post bookmarks suppress duplicate submissions and preserve server reconciliation", async () => {
  const request = defer();
  let calls = 0,
    changed;
  const store = {
    likes: {},
    setLike(id, liked, count) {
      store.likes[id] = { liked, count };
    },
  };
  const useStore = (selector) => (selector ? selector(store) : store);
  const hook = hookHarness(
    "hooks/ForumHooks/useForumPostInteractions.ts",
    "useForumPostInteractions",
    {
      axios: { isAxiosError: () => false },
      "hooks/ForumHooks/useBadgeNotifications": {
        useBadgeNotifications: () => ({ handleBadgeAwards() {} }),
      },
      "store/useLikesStore": { useLikesStore: useStore },
      "services/forumApi": {
        setPostBookmark: () => {
          calls++;
          return request.promise;
        },
      },
    },
  );
  const options = {
    item: {
      id: "post-1",
      liked_by_current_user: false,
      likes: 3,
      bookmarks: 0,
      shares: 0,
      user_id: 7,
    },
    currentUserId: 8,
    onBookmarkChange: (post) => {
      changed = post;
    },
  };
  const ready = hook.render(options);
  const first = ready.handleBookmarkPress();
  await ready.handleBookmarkPress();
  assert.equal(calls, 1);
  request.resolve({ post: { bookmarked_by_current_user: true, bookmarks: 5 } });
  await first;
  const result = hook.render(options);
  assert.equal(result.bookmarkCount, 5);
  assert.equal(result.bookmarked, true);
  assert.equal(result.bookmarkPending, false);
  assert.equal(changed.bookmarks, 5);
  const refreshed = hook.render({
    ...options,
    item: {
      ...options.item,
      bookmarks: 2,
      shares: 9,
      bookmarked_by_current_user: false,
    },
  });
  assert.equal(refreshed.bookmarkCount, 2);
  assert.equal(refreshed.bookmarked, false);
  assert.equal(refreshed.shareCount, 9);
  // Returning to the old prop values must not resurrect an obsolete override.
  assert.equal(hook.render(options).bookmarkCount, 0);
});

test("an older like response cannot overwrite a newer unlike", async () => {
  const first = defer(),
    second = defer();
  let calls = 0;
  const store = {
    likes: {},
    setLike(id, liked, count) {
      store.likes[id] = { liked, count };
    },
  };
  const hook = hookHarness(
    "hooks/ForumHooks/useForumPostInteractions.ts",
    "useForumPostInteractions",
    {
      axios: { isAxiosError: () => false },
      "hooks/ForumHooks/useBadgeNotifications": {
        useBadgeNotifications: () => ({ handleBadgeAwards() {} }),
      },
      "store/useLikesStore": {
        useLikesStore: (selector) => (selector ? selector(store) : store),
      },
      "services/forumApi": {
        setPostLike: () => (++calls === 1 ? first.promise : second.promise),
      },
    },
  );
  const options = {
    item: {
      id: "post-1",
      liked_by_current_user: false,
      likes: 3,
      shares: 0,
      user_id: 7,
    },
    currentUserId: 8,
  };
  const like = hook.render(options).toggleLikePress();
  const unlike = hook.render(options).toggleLikePress();
  second.resolve({ post: { liked_by_current_user: false, likes: 3 } });
  await unlike;
  first.resolve({ post: { liked_by_current_user: true, likes: 4 } });
  await like;
  assert.equal(hook.render(options).liked, false);
  assert.equal(store.likes["post-1"].count, 3);
});

test("a media-like response arriving after unmount cannot update shared likes", async () => {
  const response = defer();
  const store = {
    likes: {},
    setLike(id, liked, count) {
      store.likes[id] = { liked, count };
    },
  };
  const hook = hookHarness(
    "hooks/ForumHooks/useForumMediaLike.ts",
    "useForumMediaLike",
    {
      "hooks/ForumHooks/useBadgeNotifications": {
        useBadgeNotifications: () => ({ handleBadgeAwards() {} }),
      },
      "store/useLikesStore": {
        useLikesStore: (selector) => (selector ? selector(store) : store),
      },
      "services/forumApi": { setPostLike: () => response.promise },
    },
  );
  const ready = hook.render({
    postId: "post-1",
    likedByCurrentUser: false,
    likesCount: 3,
  });
  const pending = ready.toggleLikePress();
  hook.unmount();
  response.resolve({ post: { liked_by_current_user: true, likes: 99 } });
  await pending;
  assert.equal(store.likes["post-1"].count, 4);
});

function shareHarness({
  authorId = 7,
  smsResult = "sent",
  available = true,
  send = async () => true,
  search = async () => [],
} = {}) {
  let shares = 0,
    smsCalls = 0;
  const hook = hookHarness(
    "hooks/ForumHooks/useForumPostShare.ts",
    "useForumPostShare",
    {
      "contexts/MessagesContext": {
        useMessagesContext: () => ({
          createOrGetConversation: async () => ({ conversationId: "dm-1" }),
          sendDirectMessage: send,
          getConversationList: () => ({ items: [], loaded: true }),
          loadConversations: async () => {},
        }),
      },
      "react-native": {
        Share: {
          sharedAction: "sharedAction",
          share: async () => ({ action: "sharedAction" }),
        },
      },
      "expo-sms": {
        isAvailableAsync: async () => available,
        sendSMSAsync: async () => {
          smsCalls++;
          return { result: smsResult };
        },
      },
      "hooks/useDebounce": { useDebounce: (value) => value },
      "services/usersApi": { searchUsers: search },
      "utils/common/getErrorMessage": {
        getErrorMessage: (error, fallback) => error.message || fallback,
      },
      "services/defaultMessagingApp": {
        getDefaultMessagingApp: async () => null,
      },
      "utils/forums/forumShareRecipients": {
        getForumShareRecipients: () => [],
      },
      "utils/forums/forumPostShare": {
        getForumPostShareText: () =>
          "Post from @fan on Tempo\ntempo://post/post-1",
      },
    },
  );
  const render = () =>
    hook.render(
      { id: "post-1", username: "fan", text: "Preview", user_id: authorId },
      1,
      async () => {
        shares++;
      },
    );
  return {
    render,
    send: async (user) => {
      render().requestSend(user);
      return render().confirmSend();
    },
    get shares() {
      return shares;
    },
    get smsCalls() {
      return smsCalls;
    },
  };
}

test("opening the share sheet and cancelled or unknown SMS results never count a share", async () => {
  for (const smsResult of ["cancelled", "unknown"]) {
    const harness = shareHarness({ smsResult });
    harness.render().open();
    assert.equal(harness.shares, 0);
    assert.equal(await harness.render().sendSms(), smsResult !== "cancelled");
    assert.equal(harness.shares, 0);
  }
  const sent = shareHarness();
  await sent.render().sendSms();
  assert.equal(sent.shares, 1);
});

test("unavailable SMS surfaces feedback and never opens a composer", async () => {
  const harness = shareHarness({ available: false });
  assert.equal(await harness.render().sendSms(), false);
  assert.match(harness.render().error, /unavailable/);
  assert.equal(harness.smsCalls, 0);
  assert.equal(harness.shares, 0);
});

test("failed DMs retain their identifier on retry and only successful sends count", async () => {
  const ids = [];
  const harness = shareHarness({
    send: async (_conversation, payload) => {
      ids.push(payload.clientId);
      if (ids.length === 1)
        throw new Error("DM privacy does not allow this message");
      return true;
    },
  });
  await harness.send({ id: 2, username: "recipient" });
  assert.match(harness.render().error, /privacy/);
  assert.equal(harness.shares, 0);
  await harness.send({ id: 2, username: "recipient" });
  assert.equal(ids[0], ids[1]);
  assert.equal(harness.shares, 1);
  assert.equal(harness.render().sentTo, "recipient");
});

test("recipient search excludes the current user and ignores stale search responses", async () => {
  const older = defer();
  const harness = shareHarness({
    search: async (query) =>
      query === "old"
        ? older.promise
        : [
            { id: 1, username: "self" },
            { id: 2, username: "new" },
          ],
  });
  harness.render().open();
  harness.render().setQuery("old");
  harness.render();
  harness.render().setQuery("new");
  harness.render();
  await flush();
  older.resolve([{ id: 3, username: "old" }]);
  await flush();
  assert.deepEqual(
    Array.from(harness.render().users, (user) => user.username),
    ["new"],
  );
});

test("recipient selection waits for confirmation and cancelling sends nothing", async () => {
  let sends = 0;
  const harness = shareHarness({
    send: async () => {
      sends++;
      return true;
    },
  });
  harness.render().requestSend({ id: 2, username: "recipient" });
  assert.equal(harness.render().confirmRecipient.username, "recipient");
  assert.equal(sends, 0);
  harness.render().cancelSend();
  await harness.render().confirmSend();
  assert.equal(sends, 0);
  assert.equal(harness.render().confirmRecipient, null);
  harness.render().requestSend({ id: 2, username: "recipient" });
  const first = harness.render().confirmSend();
  await harness.render().confirmSend();
  await first;
  assert.equal(sends, 1);
  assert.equal(harness.shares, 1);
});

test("sharing own post still sends DMs and opens SMS but never records a share", async () => {
  let sends = 0;
  const harness = shareHarness({
    authorId: 1,
    send: async () => {
      sends++;
      return true;
    },
  });
  await harness.send({ id: 2, username: "recipient" });
  assert.equal(sends, 1);
  assert.equal(harness.render().sentTo, "recipient");
  await harness.render().sendSms();
  assert.equal(harness.smsCalls, 1);
  assert.equal(harness.shares, 0);
});
