export type ComputerLevel = 'easy' | 'medium' | 'hard';

interface Ball {
  x: number;
  z: number;
  velocityX: number;
  velocityZ: number;
}

/* `error` is how far from the ball the computer may aim. Its paddle reaches 0.6 to each side, so
   anything above that is a chance to miss. `reaction` is how close the ball gets before it moves. */
const levels = {
  easy: { ballSpeed: 0.07, paddleSpeed: 0.05, error: 1.1, reaction: 0 },
  medium: { ballSpeed: 0.1, paddleSpeed: 0.08, error: 0.85, reaction: 2 },
  hard: { ballSpeed: 0.13, paddleSpeed: 0.1, error: 0.7, reaction: 5 },
};

const PADDLE_X = -4.6;
const WALL_Z = 2.45;

/* Where the ball will be when it reaches the computer's side, bounces included. */
export function landingZ({ x, z, velocityX, velocityZ }: Ball) {
  const span = 2 * WALL_Z;
  const travelled = z + (velocityZ * (PADDLE_X - x)) / velocityX + WALL_Z;
  const folded = ((travelled % (2 * span)) + 2 * span) % (2 * span);
  return (folded > span ? 2 * span - folded : folded) - WALL_Z;
}

/* Plays the left paddle. Call it once per game step for the speed of the paddle. */
export function createComputer(level: ComputerLevel) {
  const { paddleSpeed, error, reaction } = levels[level];
  let approaching = false;
  let miss = 0;

  return (ball: Ball, paddleZ: number) => {
    const wasApproaching = approaching;
    approaching = ball.velocityX < 0;
    if (approaching && !wasApproaching) miss = (Math.random() * 2 - 1) * error;

    let target = paddleZ;
    if (!approaching) target = 0;
    else if (ball.x < reaction) target = landingZ(ball) + miss;
    const distance = target - paddleZ;
    return Math.sign(distance) * Math.min(Math.abs(distance), paddleSpeed);
  };
}

export const computerBallSpeed = (level: ComputerLevel) => levels[level].ballSpeed;
