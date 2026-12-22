type GameStatusLike = {
  state?: string | null;
  completed?: boolean;
  name?: string | null;
  gameStatusDescription?: string | null;
  gameStatusDetail?: string | null;
  description?: string | null;
  detail?: string | null;
  shortDetail?: string | null;
};

export function isGameFinalStatus(status?: GameStatusLike | null) {
  if (!status) return false;

  const state = String(status.state ?? "")
    .trim()
    .toLowerCase();
  const name = String(status.name ?? "")
    .trim()
    .toLowerCase();
  const statusLabels = [
    status.gameStatusDescription,
    status.gameStatusDetail,
    status.description,
    status.detail,
    status.shortDetail,
  ].map((value) =>
    String(value ?? "")
      .trim()
      .toLowerCase(),
  );

  return (
    status.completed === true ||
    state === "post" ||
    name === "status_final" ||
    statusLabels.some((label) => /^final(?:\b|\/)/.test(label))
  );
}

// Scheduled games need updates too, so an open screen can observe kickoff.
export function shouldTrackGameUpdates(
  game?: { status?: GameStatusLike | null } | null,
) {
  const status = game?.status;
  if (!status || isGameFinalStatus(status)) return false;

  const state = String(status.state ?? "")
    .trim()
    .toLowerCase();
  if (["pre", "in", "half", "live", "in_play", "in_progress"].includes(state)) {
    return true;
  }

  const text = [status.description, status.detail, status.shortDetail]
    .map((value) => String(value ?? "").toLowerCase())
    .join(" ");
  return /\b(live|in progress|underway|ongoing)\b/.test(text);
}
