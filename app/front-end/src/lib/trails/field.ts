import type { Cell, RoundMessage, Setup, StepMessage } from './types';

const moves = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const;

/** A straight piece of light, from one cell to another. */
export interface Run {
  from: Cell;
  to: Cell;
}

export interface TrackedRider {
  cells: Cell[];
  /** The cells of the last step, the one before it included. The picture moves along them. */
  path: Cell[];
}

/* The light on the grid, put together from the server's steps. Each step only says where the riders are now. */
export default class Field {
  riders: Record<number, TrackedRider> = {};

  constructor(private setup: Pick<Setup, 'width' | 'joined'>) {}

  start({ trails, riders }: RoundMessage) {
    this.riders = {};
    riders.forEach(({ seat, x, y }) => {
      this.riders[seat] = { cells: [...(trails[seat] ?? [])], path: [[x, y]] };
    });
  }

  apply({ riders }: StepMessage) {
    riders.forEach(({ seat, x, y, direction, length }) => {
      const rider = this.riders[seat];
      if (!rider) return;
      const last = rider.path[rider.path.length - 1];
      rider.path = this.between(last, [x, y], moves[direction]);
      rider.cells.push(...rider.path.slice(1));
      rider.cells.splice(0, rider.cells.length - length);
    });
  }

  /* A rider only goes straight within a step, by two cells at most. */
  private between(from: Cell, to: Cell, [dx, dy]: readonly [number, number]): Cell[] {
    const path: Cell[] = [from];
    let [x, y] = from;
    for (let i = 0; i < 3 && (x !== to[0] || y !== to[1]); i++) {
      x += dx;
      y += dy;
      if (this.setup.joined) x = (x + this.setup.width) % this.setup.width;
      path.push([x, y]);
    }
    // A step was missed
    return x === to[0] && y === to[1] ? path : [to];
  }
}

export const areNeighbours = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

/** Joins cells into straight pieces, so that a long trail is only a few boxes. */
export function toRuns(cells: Cell[]): Run[] {
  const runs: Run[] = [];
  cells.forEach((cell, index) => {
    const run = runs[runs.length - 1];
    if (index === 0 || !areNeighbours(cells[index - 1], cell)) {
      // The start, or the other side of an open edge
      runs.push({ from: cell, to: cell });
      return;
    }
    const isStraight =
      (run.from[0] === cell[0] && run.to[0] === cell[0]) || (run.from[1] === cell[1] && run.to[1] === cell[1]);
    if (isStraight) run.to = cell;
    else runs.push({ from: run.to, to: cell });
  });
  return runs;
}
