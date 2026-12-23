import type { ArenaId, CharacterId, Style } from '@/lib/game/arsenal';
import type { Ranks } from '@/lib/ranks';

/* What the lobby and its server agree on. See the back end's "party" app. */

export type Mode = 'duel' | 'four' | 'hockey' | 'trails' | 'computer' | 'local';

export interface Choice {
  mode: Mode;
  style: Style;
  /** Null for a different one every time. */
  arena: ArenaId | null;
}

export interface Member {
  id: number;
  name: string;
  image_url: string | null;
  level: number;
  crests: Ranks;
  character: CharacterId | null;
  state: 'here' | 'away' | 'playing';
}

export interface Party {
  id: string;
  host: number;
  you: number;
  size: number;
  choice: Choice;
  /** Those the server can start. */
  modes: Mode[];
  members: Member[];
  invited: { id: number; name: string }[];
}

export type Problem =
  | 'closed'
  | 'uninvited'
  | 'full'
  | 'not_friends'
  | 'invited'
  | 'removed'
  | 'alone'
  | 'too_many'
  | 'away'
  | 'busy';

export type PartyMessage =
  | ({ action: 'party' } & Party)
  | { action: 'problem'; problem: Problem }
  | { action: 'launch'; link: string }
  | { action: 'moved' };

/** "focus" is the part of the picture that a card, which is wider than most pictures, keeps in view. */
export const modes: Record<Mode, { size: number; image: string; focus: string; href: string }> = {
  duel: { size: 2, image: '/assets/images/art/table.jpg', focus: '50% 40%', href: '/game/RemoteMatchGame' },
  four: { size: 4, image: '/assets/images/art/table-four.jpg', focus: '50% 45%', href: '/game/four' },
  hockey: { size: 2, image: '/assets/images/art/hockey.jpg', focus: '50% 60%', href: '/game/hockey' },
  trails: { size: 4, image: '/assets/images/art/trails.jpg', focus: '50% 40%', href: '/game/trails/play?mode=online' },
  computer: { size: 1, image: '/assets/images/players/player-4.jpg', focus: '50% 14%', href: '/game/Computer' },
  local: { size: 1, image: '/assets/images/art/local.jpg', focus: '50% 26%', href: '/game/Local' },
};

/** Whose ranks a mode shows. */
export const ladderOf = (mode: Mode) => (mode === 'hockey' || mode === 'trails' ? mode : 'pong');

export const isMode = (value: unknown): value is Mode => typeof value === 'string' && value in modes;

/** The party that the link of a notification leads to, if it is an invitation. */
export const partyOf = (link: string | null | undefined) => /\/game\?party=(\w+)$/.exec(link ?? '')?.[1] ?? null;
