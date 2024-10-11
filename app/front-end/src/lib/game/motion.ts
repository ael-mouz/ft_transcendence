/* The server moves the ball and sends its place up to 30 times a second. This turns those updates into smooth movement
   on the screen. */

export interface ServerEvent {
  type: 'hit' | 'wall' | 'score' | 'serve';
  x: number;
  z: number;
  seat?: number;
  rally?: number;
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
  events: ServerEvent[];
}

export interface Positions {
  x: number;
  z: number;
  paddles: [number, number];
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

/* The end of a match is shown again: this much of it, at this speed. */
const REPLAY_MS = 900;
const REPLAY_SPEED = 0.4;

export class Motion {
  private updates: Update[] = [];
  /** Of the last point, for the replay. */
  private seen: { time: number; event: ServerEvent }[] = [];
  private replayedAt: number | null = null;
  private events: { time: number; event: ServerEvent }[] = [];
  /** This computer's clock minus the clock of the match. */
  private offset: number | null = null;
  private delay = 50;
  private receivedAt = -Infinity;

  push(update: Update, now: number) {
    this.replayedAt = null;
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
    // Enough for the replay: a second at the highest rate of updates
    if (this.updates.length > 30) this.updates.shift();
    const events = update.events.map((event) => ({ time, event }));
    this.events.push(...events);
    this.seen.push(...events);
    if (this.seen.length > 20) this.seen.splice(0, this.seen.length - 20);
    this.receivedAt = now;
  }

  get isReplaying() {
    return this.replayedAt !== null;
  }

  /** Shows the last point again, slowly. Returns how long that takes, or 0 when the match did not end with one. */
  replay(now: number) {
    const last = this.latest();
    if (!last?.events.some(({ type }) => type === 'score')) return 0;
    const length = Math.min(REPLAY_MS, timeOf(last) - timeOf(this.updates[0]));
    this.replayedAt = now;
    const from = timeOf(last) - length;
    this.events = this.seen.filter(({ time }) => time > from);
    return length / REPLAY_SPEED;
  }

  /** Which moment of the match the picture shows. */
  private timeAt(now: number) {
    const last = this.latest();
    if (this.replayedAt === null || !last) return now - this.offset! - this.delay;
    const length = Math.min(REPLAY_MS, timeOf(last) - timeOf(this.updates[0]));
    return Math.min(timeOf(last), timeOf(last) - length + (now - this.replayedAt) * REPLAY_SPEED);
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
    const last = this.latest();
    if (!last || this.offset === null) return null;
    const time = this.timeAt(now);
    // The replay ends where the ball went out
    if (this.replayedAt !== null && time >= timeOf(last))
      return { x: last.ball_position_x, z: last.ball_position_z, paddles: last.paddles };
    const next = this.updates.findIndex((update) => timeOf(update) > time);
    if (next === -1) {
      const guess = Math.min(time - timeOf(last), MAX_GUESS_MS) * STEPS_PER_MS;
      return {
        x: clamp(last.ball_position_x + last.ball_velocity_x * guess, 5.1),
        z: clamp(last.ball_position_z + last.ball_velocity_z * guess, 2.45),
        paddles: last.paddles,
      };
    }
    const to = this.updates[next];
    const from = this.updates[Math.max(next - 1, 0)];
    // A new ball appears in the middle. It does not fly there.
    const isServe = to.events.some(({ type }) => type === 'serve');
    const part = next === 0 || isServe ? 0 : (time - timeOf(from)) / (timeOf(to) - timeOf(from));
    return {
      x: mix(from.ball_position_x, to.ball_position_x, part),
      z: mix(from.ball_position_z, to.ball_position_z, part),
      paddles: [mix(from.paddles[0], to.paddles[0], part), mix(from.paddles[1], to.paddles[1], part)],
    };
  }

  /** The events that the picture has reached since the last call. */
  takeEvents(now: number): ServerEvent[] {
    if (this.offset === null) return [];
    const time = this.timeAt(now);
    const count = this.events.findIndex((event) => event.time > time);
    return this.events.splice(0, count === -1 ? this.events.length : count).map(({ event }) => event);
  }
}

const PADDLE_LIMIT = 2;
const SETTLE_MS = 300;

/* The player's own paddle moves at once, without waiting for the server's answer. When it rests, it settles where the
   server has it. */
export class OwnPaddle {
  private speed = 0;
  private stoppedAt = -Infinity;
  z = 0;

  move(speed: number, now: number) {
    if (this.speed && !speed) this.stoppedAt = now;
    this.speed = speed;
  }

  reset() {
    this.z = 0;
  }

  update(seconds: number, now: number, serverZ: number) {
    if (this.speed) {
      this.z = clamp(this.z + this.speed * seconds * 1000 * STEPS_PER_MS, PADDLE_LIMIT);
      // Much further away than a slow connection explains
      if (Math.abs(serverZ - this.z) > 2) this.z = serverZ;
    } else if (now - this.stoppedAt > SETTLE_MS) {
      this.z = mix(this.z, serverZ, 1 - Math.exp(-12 * seconds));
    }
    return this.z;
  }
}
