import type { ArenaId, OrbId, Style } from '@/lib/game/arsenal';
import type { Rank } from '@/lib/ranks';

/* What the server says about light trails. The words for all of it are under "trails" in src/text/en.json. */

export type Direction = 'up' | 'right' | 'down' | 'left';
/** The orbs of this game. Their looks and names are shared with Pong. */
export type Orb = Extract<OrbId, 'shield' | 'rush' | 'slow' | 'shrink'>;
export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';
export type Cause = 'wall' | 'light' | 'fire' | 'left';
export type TrailsMode = 'online' | 'private' | 'computer' | 'local';
export type Level = 'easy' | 'medium' | 'hard';
export type Cell = [number, number];

/** By seat. */
export type BySeat<T> = Record<number, T>;

export interface Setup {
  match: string;
  mode: TrailsMode;
  /** The seats that this page plays: one, or two when friends share a keyboard. */
  you: number[];
  players: {
    seat: number;
    user_id: number | null;
    name: string;
    image_url: string | null;
    is_computer: boolean;
    rating: number | null;
    tier: Tier | null;
  }[];
  scores: BySeat<number>;
  arena: ArenaId;
  style: Style;
  width: number;
  height: number;
  towers: Cell[];
  /** Whether the left and the right edge lead to each other. */
  joined: boolean;
  /** Whether the border burns inward. */
  burns: boolean;
  /** Rounds that win the match. */
  target: number;
}

export interface RiderState {
  seat: number;
  x: number;
  y: number;
  direction: Direction;
  /** Cells of light behind the rider. */
  length: number;
  alive: boolean;
  /** From 0 to 100. */
  energy: number;
  boost: boolean;
  shield: boolean;
  slow: boolean;
}

export interface Crash {
  seat: number;
  step: number;
  cause: Cause;
  by: number | null;
}

export type StepEvent = { seat: number; x: number; y: number } & (
  | { type: 'crash'; cause: Cause; by: number | null }
  | { type: 'orb'; orb: Orb }
  | { type: 'shield' }
);

export interface Step {
  step: number;
  /** Steps a second. */
  speed: number;
  /** Cells of the border that have burned away. */
  edge: number;
  orbs: [number, number, Orb][];
  riders: RiderState[];
}

export interface StepMessage extends Step {
  events: StepEvent[];
}

export interface RoundMessage extends Step {
  number: number;
  /** Until the riders start. 0 for a round that is already running. */
  seconds: number;
  scores: BySeat<number>;
  trails: BySeat<Cell[]>;
}

export interface RoundResult {
  winner: number | null;
  scores: BySeat<number>;
  crashes: Crash[];
  is_last: boolean;
}

export interface MatchEnd {
  winner: number;
  forfeit: boolean;
  /** Seats, from first to last. */
  placing: number[];
  scores: BySeat<number>;
  riders: BySeat<{ takedowns: number; distance: number; boosted: number; orbs: number }>;
  /** Before and after. Empty when the match isn't ranked. */
  ratings: BySeat<[number, number]>;
  record_id: number | null;
}

export interface Queue {
  waited: number;
  waiting: number;
  /** Riders of the next match, you included. */
  found: number;
  seconds: number | null;
}

export interface RoomState {
  id: string;
  arena: ArenaId;
  style: Style;
  host: number;
  you: number;
  members: { id: number; name: string; image_url: string | null }[];
}

/* ---- The API ---- */

export interface Standing {
  position: number;
  username: string;
  image_url: string | null;
  rating: number;
  tier: Tier;
  crest: Rank;
  best: number;
  played: number;
  wins: number;
}

export interface Leaderboard {
  players: Standing[];
  me: Standing | null;
}

export interface SavedPlayer {
  seat: number;
  name: string;
  /** Null for the computer and for deleted accounts. */
  username: string | null;
  image_url: string | null;
  is_computer: boolean;
  is_winner: boolean;
  score: number;
  place: number | null;
  rating: [number, number] | null;
  takedowns?: number;
  distance?: number;
  boosted?: number;
  orbs?: number;
}

export interface SavedMatch {
  id: number;
  mode: TrailsMode;
  level: Level | null;
  date: string;
  seconds: number;
  ended_by: 'score' | 'forfeit';
  arena: ArenaId;
  style: Style;
  players: SavedPlayer[];
}

export const trailsMatchPath = (id: string) => `trails/matches/${encodeURIComponent(id)}`;

export interface MatchDetails extends SavedMatch {
  rounds: { winner: number | null; seconds: number; crashes: Crash[] }[];
}

export interface PlayerSummary {
  username: string;
  image_url: string | null;
  rating: Standing | null;
  totals: { rounds: number; takedowns: number; seconds: number };
  matches: SavedMatch[];
}
