import type { PlayoffRound } from "types/playoffs";
import { getBracketLayout, type BracketNode } from "./bracketLayout";
// Generic geometry while the backend supplies the league-specific template.
const LOADING_ROUNDS: PlayoffRound[] = [8, 4, 2, 1].map((count, round) => ({
  id: String(round),
  name: "",
  order: round + 1,
  matchups: Array.from({ length: count }, (_, slot) => ({
    id: `loading-${round}-${slot}`,
    name: "",
    league: null,
    bestOf: 1,
    status: "scheduled",
    winnerId: null,
    winnerAltId: null,
    nextSeriesId:
      round < 3 ? `loading-${round + 1}-${Math.floor(slot / 2)}` : null,
    teams: [null, null],
    games: [],
  })),
}));

export interface BracketSkeletonNode extends BracketNode {
  isBye: boolean;
}

/** Use the same league format and geometry for loading and undecided brackets. */
export function getBracketSkeletonLayout(
  rounds: PlayoffRound[] = LOADING_ROUNDS,
) {
  const layout = getBracketLayout(rounds);
  const nodes: BracketSkeletonNode[] = layout.nodes.map((node) => ({
    ...node,
    isBye: !!node.bye,
  }));
  return { ...layout, nodes, roundCount: layout.rounds.length };
}
