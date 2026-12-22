/* The server moves the ball and sends its place up to 30 times a second. This turns those updates into smooth movement
   on the screen. */

import type { AttackId, EffectId, OrbId } from './arsenal';

export interface ServerEvent {
  type: 'hit' | 'wall' | 'score' | 'serve' | 'gate' | 'orb' | 'attack' | 'strike' | 'block';
  x: number;
  z: number;
  seat?: number;
  rally?: number;
  kind?: AttackId | OrbId;
}

/** What the arcade style adds. Lists hold the left player, then the right one. */
export interface Arcade {
  is_hidden: boolean;
  lengths: [number, number];
  energy: [number, number];
  effects: [EffectId[], EffectId[]];
  /** What the ball will do after their next hit. */
  armed: [(AttackId | OrbId)[], (AttackId | OrbId)[]];
  orb: { kind: OrbId; x: number; z: number; side: 1 | -1 } | null;
  /** Where the gate of Tidegate is, across the table. */
  gate: number | null;
  wind: -1 | 0 | 1;
}

export interface Update {
  /** Steps of the game so far. */
  tick: number;
  ball_position_x: number;
  ball_position_z: number;
  /** Per step. */
  ball_velocity_x: number;
  ball_velocity_z: number;
  /** The left paddle, then the right one. */
  paddles: [number, number];
  arcade?: Arcade;
  events: ServerEvent[];
}

export interface Positions {
  x: number;
  z: number;
  paddles: [number, number];
  arcade?: Arcade;
}

const STEPS_PER_MS = 60 / 1000;
/* Shows the past by one update and this much more, so that the next update is there in time. */
const SPARE_MS = 15;
/* How long the ball goes on by itself when an update is late. */
const MAX_GUESS_MS = 80;
/* Clocks further apart than this mean that the match stood still in between. */
const RESTART_MS = 250;

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
const timeOf = ({ tick }: Update) => tick / STEPS_PER_MS;

/* Only the orb and the gate move. The rest changes at once. */
const mixArcade = (from: Arcade, to: Arcade, part: number): Arcade => ({
  ...from,
  orb:
    from.orb && to.orb && from.orb.side === to.orb.side
      ? { ...from.orb, x: mix(from.orb.x, to.orb.x, part) }
      : from.orb,
  gate: from.gate !== null && to.gate !== null ? mix(from.gate, to.gate, part) : from.gate,
});

export class Motion {
  private updates: Update[] = [];
  private events: { time: number; event: ServerEvent }[] = [];
  /** This computer's clock minus the clock of the match. */
  private offset: number | null = null;
  private delay = 50;
  private receivedAt = -Infinity;
  /** Where the ball was last seen. A hidden ball has no place. */
  private seen = { x: 0, z: 0 };

  push(update: Update, now: number) {
    const time = timeOf(update);
    const offset = now - time;
    const previous = this.updates[this.updates.length - 1];
    if (this.offset === null || Math.abs(offset - this.offset) > RESTART_MS) {
      this.updates = [];
      this.offset = offset;
    } else {
      // The fastest update shows the real difference; slower ones only waited on the way.
      this.offset = offset < this.offset ? offset : mix(this.offset, offset, 0.01);
      if (previous && time > timeOf(previous)) this.delay = mix(this.delay, time - timeOf(previous) + SPARE_MS, 0.1);
    }
    this.updates.push(update);
    if (this.updates.length > 30) this.updates.shift();
    this.events.push(...update.events.map((event) => ({ time, event })));
    this.receivedAt = now;
  }

  /** Whether the game is running, and not paused or waiting for somebody. */
  isRunning(now: number) {
    return now - this.receivedAt < RESTART_MS;
  }

  /** What the server last said, without smoothing. */
  latest(): Update | undefined {
    return this.updates[this.updates.length - 1];
  }

  positions(now: number): Positions | null {
    const positions = this.locate(now);
    if (positions?.arcade?.is_hidden) return { ...positions, ...this.seen };
    if (positions) this.seen = { x: positions.x, z: positions.z };
    return positions;
  }

  private locate(now: number): Positions | null {
    const last = this.latest();
    if (!last || this.offset === null) return null;
    const time = now - this.offset - this.delay;
    const next = this.updates.findIndex((update) => timeOf(update) > time);
    if (next === -1) {
      const guess = Math.min(time - timeOf(last), MAX_GUESS_MS) * STEPS_PER_MS;
      return {
        x: clamp(last.ball_position_x + last.ball_velocity_x * guess, 5.1),
        z: clamp(last.ball_position_z + last.ball_velocity_z * guess, 2.45),
        paddles: last.paddles,
        arcade: last.arcade,
      };
    }
    const to = this.updates[next];
    const from = this.updates[Math.max(next - 1, 0)];
    // A new ball appears in the middle. It does not fly there.
    const isServe = to.events.some(({ type }) => type === 'serve') || from.arcade?.is_hidden || to.arcade?.is_hidden;
    const part = next === 0 || isServe ? 0 : (time - timeOf(from)) / (timeOf(to) - timeOf(from));
    return {
      x: mix(from.ball_position_x, to.ball_position_x, part),
      z: mix(from.ball_position_z, to.ball_position_z, part),
      paddles: [mix(from.paddles[0], to.paddles[0], part), mix(from.paddles[1], to.paddles[1], part)],
      arcade: from.arcade && to.arcade && mixArcade(from.arcade, to.arcade, part),
    };
  }

  /** The events that the picture has reached since the last call. */
  takeEvents(now: number): ServerEvent[] {
    if (this.offset === null) return [];
    const time = now - this.offset - this.delay;
    const count = this.events.findIndex((event) => event.time > time);
    return this.events.splice(0, count === -1 ? this.events.length : count).map(({ event }) => event);
  }
}

const TABLE_WIDTH = 5;
const SETTLE_MS = 300;

/* The player's own paddle moves at once, without waiting for the server's answer. When it rests, it settles where the
   server has it. */
export class OwnPaddle {
  private wanted = 0;
  private speed = 0;
  private movedAt = -Infinity;
  private length = 1;
  private pace = 1;
  z = 0;

  /** With a grip, the paddle slides: it needs time to reach its speed and to stop. */
  constructor(private grip = 0) {}

  move(speed: number) {
    this.wanted = speed;
  }

  reset() {
    this.z = 0;
    this.speed = 0;
  }

  /** What attacks and orbs do to the paddle. A pace below 0 swaps the keys. */
  change(length: number, pace: number) {
    this.length = length;
    this.pace = pace;
  }

  update(seconds: number, now: number, serverZ: number) {
    const steps = seconds * 1000 * STEPS_PER_MS;
    const wanted = this.wanted * this.pace;
    this.speed = this.grip ? this.speed + clamp(wanted - this.speed, this.grip * steps) : wanted;
    if (this.speed) {
      this.movedAt = now;
      this.z = clamp(this.z + this.speed * steps, (TABLE_WIDTH - this.length) / 2);
      // Much further away than a slow connection explains
      if (Math.abs(serverZ - this.z) > 2) this.z = serverZ;
    } else if (now - this.movedAt > SETTLE_MS) {
      this.z = mix(this.z, serverZ, 1 - Math.exp(-12 * seconds));
    }
    return this.z;
  }
}
