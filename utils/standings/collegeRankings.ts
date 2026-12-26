import type {
  CollegePollType,
  CollegeTeamRank,
  League,
  RankPoll,
} from "@/types/rankings";
import { isVolleyballLeague } from "utils/volleyball";

type PollType = CollegePollType;

type RawPoll = {
  type?: unknown;
  shortName?: unknown;
  name?: unknown;
  displayName?: unknown;
  headline?: unknown;
  description?: unknown;
  id?: unknown;
  ranks?: unknown;
  outsideTop25?: unknown;
  droppedOut?: unknown;
};

const POLL_NAMES: Record<PollType, string> = {
  ap: "AP Poll",
  coaches: "Coaches Poll",
  cfp: "CFP Rankings",
  fcs: "FCS Coaches Poll",
  uscho: "USCHO Poll",
  d1baseball: "D1 Baseball Poll",
  d1softball: "D1 Softball Poll",
  tournament: "Tournament Seedings",
};

const POLL_TYPES: PollType[] = ["ap", "coaches", "cfp", "fcs"];

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const toStringValue = (value: unknown): string => {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return "";
};

const toTeamRanks = (value: unknown): CollegeTeamRank[] => {
  return Array.isArray(value) ? (value as CollegeTeamRank[]) : [];
};

const getPollSearchText = (poll: RawPoll): string => {
  return [
    poll.type,
    poll.shortName,
    poll.name,
    poll.displayName,
    poll.headline,
    poll.description,
    poll.id,
  ]
    .map(toStringValue)
    .filter(Boolean)
    .join(" ")
    .trim()
    .toLowerCase();
};

// Identify FCS by its teams because the returned poll type can be misleading.
const containsFCSTeams = (poll: RawPoll): boolean => {
  const ranks = toTeamRanks(poll.ranks);

  return ranks.some((rank) => {
    const groupShortName = rank.team?.groups?.shortName;
    const parentShortName = rank.team?.groups?.parent?.shortName;

    return (
      groupShortName?.trim().toUpperCase() === "FCS" ||
      parentShortName?.trim().toUpperCase() === "FCS"
    );
  });
};

const isFCSPoll = (poll: RawPoll): boolean => {
  const searchText = getPollSearchText(poll);

  return searchText.includes("fcs") || containsFCSTeams(poll);
};

const matchesPollType = (poll: RawPoll, type: PollType): boolean => {
  const searchText = getPollSearchText(poll);
  const rawType = toStringValue(poll.type).trim().toLowerCase();
  const fcs = isFCSPoll(poll);

  switch (type) {
    case "fcs":
      return fcs && (searchText.includes("coach") || rawType === "ap");

    case "ap":
      return (
        !fcs &&
        (rawType === "ap" ||
          searchText.includes("ap poll") ||
          searchText.includes("associated press") ||
          searchText.includes("ap top 25"))
      );

    case "coaches":
      return (
        !fcs &&
        (rawType === "coaches" ||
          rawType === "coach" ||
          searchText.includes("coaches poll") ||
          searchText.includes("coaches' poll") ||
          searchText.includes("afca coaches") ||
          searchText.includes("usa today coaches"))
      );

    case "cfp":
      return (
        !fcs &&
        (rawType === "cfp" ||
          rawType === "playoff" ||
          searchText.includes("cfp") ||
          searchText.includes("college football playoff") ||
          searchText.includes("playoff rankings"))
      );

    default:
      return false;
  }
};

const getPollCandidates = (rawValue: unknown): RawPoll[] => {
  if (Array.isArray(rawValue)) {
    return rawValue.filter(isRecord) as RawPoll[];
  }

  if (!isRecord(rawValue)) {
    return [];
  }

  if (Array.isArray(rawValue.rankings)) {
    return rawValue.rankings.filter(isRecord) as RawPoll[];
  }

  return [];
};

const normalizePoll = (poll: RawPoll | undefined, type: PollType): RankPoll => {
  if (!poll) {
    return {
      type,
      shortName: POLL_NAMES[type],
      ranks: [],
      outsideTop25: [],
      droppedOut: [],
    };
  }

  return {
    type,
    shortName:
      toStringValue(poll.shortName) ||
      toStringValue(poll.name) ||
      toStringValue(poll.displayName) ||
      POLL_NAMES[type],
    ranks: toTeamRanks(poll.ranks),
    outsideTop25: toTeamRanks(poll.outsideTop25),
    droppedOut: toTeamRanks(poll.droppedOut),
  };
};

const normalizeRankings = (rawValue: unknown): RankPoll[] => {
  const candidates = getPollCandidates(rawValue);

  return POLL_TYPES.map((type) => {
    const matchingPoll = candidates.find((poll) => matchesPollType(poll, type));

    return normalizePoll(matchingPoll, type);
  });
};

const toNumberValue = (value: unknown): number => {
  const number = Number(toStringValue(value));
  return Number.isFinite(number) ? number : 0;
};

const normalizeBaseballRanks = (value: unknown): CollegeTeamRank[] => {
  if (!Array.isArray(value)) return [];

  return value.filter(isRecord).map((rank) => ({
    current: toNumberValue(rank.current),
    previous: toNumberValue(rank.previous),
    points: toNumberValue(rank.points),
    firstPlaceVotes: toNumberValue(rank.firstPlaceVotes),
    trend: toStringValue(rank.trend),
    recordSummary: toStringValue(rank.recordSummary),
    team: isRecord(rank.team) ? (rank.team as CollegeTeamRank["team"]) : null,
    date: toStringValue(rank.date),
    lastUpdated: toStringValue(rank.lastUpdated),
  }));
};

const isTournamentPoll = (poll: RawPoll) =>
  toStringValue(poll.type).toLowerCase().includes("tournament") ||
  getPollSearchText(poll).includes("tournament seed");

function getBaseballPolls(response: unknown, league: "cb" | "sb"): RankPoll[] {
  const byKey =
    isRecord(response) && isRecord(response.rankings) ? response.rankings : {};
  const candidates = getPollCandidates(byKey.all ?? response);
  const isSoftball = league === "sb";

  // The current softball response and older caches can use different keys.
  const primary =
    (isSoftball
      ? [byKey.d1SoftballPoll, byKey.d1BaseballPoll]
      : [byKey.d1BaseballPoll]
    ).find(isRecord) ?? candidates.find((poll) => !isTournamentPoll(poll));
  const tournament =
    (isSoftball
      ? [
          byKey.sbTournamentPoll,
          byKey.softballTournamentPoll,
          byKey.cbTournamentPoll,
        ]
      : [byKey.cbTournamentPoll]
    ).find(isRecord) ?? candidates.find(isTournamentPoll);

  const polls: [RawPoll | undefined, PollType][] = [
    [primary, isSoftball ? "d1softball" : "d1baseball"],
    [tournament, "tournament"],
  ];
  return polls.flatMap(([poll, type]) =>
    poll
      ? [
          {
            ...normalizePoll(poll, type),
            name: toStringValue(poll.name) || undefined,
            ranks: normalizeBaseballRanks(poll.ranks),
            droppedOut: normalizeBaseballRanks(poll.droppedOut),
          },
        ]
      : [],
  );
}

// These are backend poll responses; football keeps its four selector slots.
export function getRankingPolls(response: unknown, league: League): RankPoll[] {
  if (league === "cfb") return normalizeRankings(response);
  if (league === "cb" || league === "sb")
    return getBaseballPolls(response, league);
  if (isVolleyballLeague(league)) {
    const polls =
      isRecord(response) && isRecord(response.rankings)
        ? response.rankings.all
        : response;
    const candidates = getPollCandidates(polls);
    const coaches = candidates.find(
      (poll) =>
        matchesPollType(poll, "coaches") ||
        /\bavca\b/i.test(getPollSearchText(poll)),
    );
    const seedings = candidates.find(isTournamentPoll);
    const volleyballPolls = [
      [coaches, "coaches"],
      [seedings, "tournament"],
    ] as const;
    return volleyballPolls.flatMap(([poll, type]) =>
      poll && toTeamRanks(poll.ranks).length ? [normalizePoll(poll, type)] : [],
    );
  }
  if (league === "mch" || league === "wch") {
    const type = league === "mch" ? "uschomenspoll" : "uschowomenspoll";
    const poll = getPollCandidates(response).find((poll) => {
      const rawType = toStringValue(poll.type).trim().toLowerCase();
      return rawType === type || rawType === "uscho";
    });
    return poll ? [normalizePoll(poll, "uscho")] : [];
  }
  return isRecord(response) && Array.isArray(response.rankings)
    ? (response.rankings as RankPoll[])
    : [];
}

// Empty CFP selector slots do not count as published rankings.
export function getDefaultCollegePollType(
  rankings: readonly RankPoll[],
): "ap" | "cfp" {
  return rankings.some((poll) => poll.type === "cfp" && poll.ranks.length > 0)
    ? "cfp"
    : "ap";
}
