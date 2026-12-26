import type { VolleyballPlay } from "types/volleyball/volleyball";

export type VolleyballSide = "away" | "home";

type TeamIds = Record<VolleyballSide, number>;

export function volleyballPlayPeriod(play: VolleyballPlay) {
  return play.period && play.period > 0 ? play.period : null;
}

export function getVolleyballPlayEvents(
  plays: readonly VolleyballPlay[],
  teamIds: TeamIds,
) {
  return plays.map((play, index) => {
    const previous = plays[index - 1];
    const period = volleyballPlayPeriod(play);
    const teamId = play.team?.id;
    const team: VolleyballSide | null =
      teamId && teamId === teamIds.away
        ? "away"
        : teamId && teamId === teamIds.home
          ? "home"
          : null;
    let point: VolleyballSide | null = null;

    // The play's listed team can be the team that committed the error.
    if (
      previous &&
      period !== null &&
      period === volleyballPlayPeriod(previous) &&
      previous.homeScore != null &&
      previous.awayScore != null &&
      play.homeScore != null &&
      play.awayScore != null
    ) {
      const homeChange = play.homeScore - previous.homeScore;
      const awayChange = play.awayScore - previous.awayScore;
      if (homeChange === 1 && awayChange === 0) point = "home";
      if (awayChange === 1 && homeChange === 0) point = "away";
    } else if (play.scoringPlay) {
      if (play.homeScore === 1 && play.awayScore === 0) point = "home";
      if (play.awayScore === 1 && play.homeScore === 0) point = "away";
    }

    const scoringSide = point ?? (play.scoringPlay ? team : null);
    const isPoint = Boolean(point || play.scoringPlay);
    const description = play.text?.trim();
    let title = isPoint ? "Point" : "Play";
    if (description) {
      if (/\b(service|serve|serving)\s+error\b/i.test(description)) {
        title = "Service Error";
      } else if (/\b(attack|hitting)\s+error\b/i.test(description)) {
        title = "Attack Error";
      } else if (/\b(timeout|time out)\b/i.test(description)) {
        title = "Timeout";
      } else if (/\bsubstitution\b/i.test(description)) {
        title = "Substitution";
      } else if (/\b(service ace|ace by)\b/i.test(description)) {
        title = "Service Ace";
      } else if (/\bkill\b/i.test(description)) {
        title = "Kill";
      } else if (
        /\b(block solo|block assist|blocked by|block by)\b/i.test(description)
      ) {
        title = "Block";
      }
    }

    return {
      play,
      period,
      team,
      scoringSide,
      isPoint,
      title,
      description:
        description || (isPoint ? "Point recorded" : "Play recorded"),
    };
  });
}
