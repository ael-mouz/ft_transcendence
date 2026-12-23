import type { Direction } from './types';

const ARROWS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowRight: 'right',
  ArrowDown: 'down',
  ArrowLeft: 'left',
};
const LETTERS: Record<string, Direction> = { KeyW: 'up', KeyD: 'right', KeyS: 'down', KeyA: 'left' };
const RIGHT_BOOST = ['Enter', 'ShiftRight'];
const LEFT_BOOST = ['Space', 'ShiftLeft'];
const PAUSE = ['KeyP', 'Escape'];
/* How far a finger moves before it is a turn. */
const SWIPE = 22;

const clockwise: Direction[] = ['up', 'right', 'down', 'left'];

/** On a narrow screen the arena stands on its end, a quarter turn to the left. */
export const fromScreen = (direction: Direction, isTurned: boolean) =>
  isTurned ? clockwise[(clockwise.indexOf(direction) + 1) % 4] : direction;

interface Controls {
  /** One seat, or two: the first with the arrows, the second with the letters. */
  seats: number[];
  field: HTMLElement;
  isTurned: () => boolean;
  onTurn: (seat: number, direction: Direction) => void;
  onBoost: (seat: number, on: boolean) => void;
  onPause: () => void;
}

/* Listens to the keyboard, and to swipes on the arena: two riders have half of it each. Returns a function that stops listening. */
export default function listen({ seats, field, isTurned, onTurn, onBoost, onPause }: Controls) {
  const [first, second = first] = seats;
  const boosting = new Set<number>();
  const turn = (seat: number, direction: Direction) => onTurn(seat, fromScreen(direction, isTurned()));
  const boost = (seat: number, on: boolean) => {
    if (boosting.has(seat) === on) return;
    if (on) boosting.add(seat);
    else boosting.delete(seat);
    onBoost(seat, on);
  };
  const boostSeat = (code: string) =>
    RIGHT_BOOST.includes(code) ? first : LEFT_BOOST.includes(code) ? second : undefined;
  // Buttons and links in front of the arena keep their keys
  const isElsewhere = ({ target }: Event) =>
    target instanceof HTMLElement && !!target.closest('a, button, input, select');

  const press = (event: KeyboardEvent) => {
    const { code, repeat } = event;
    const seat = boostSeat(code);
    if (seat !== undefined && isElsewhere(event)) return;
    if (code in ARROWS || code in LETTERS || seat !== undefined) event.preventDefault();
    if (repeat) return;
    if (code in ARROWS) turn(first, ARROWS[code]);
    else if (code in LETTERS) turn(second, LETTERS[code]);
    else if (seat !== undefined) boost(seat, true);
    else if (PAUSE.includes(code)) onPause();
  };
  const release = ({ code }: KeyboardEvent) => {
    const seat = boostSeat(code);
    if (seat !== undefined) boost(seat, false);
  };
  // A key released in another window is never reported here
  const releaseAll = () => Array.from(boosting).forEach((seat) => boost(seat, false));

  // One finger steers each seat
  const fingers = new Map<number, { id: number; x: number; y: number }>();
  const touch = ({ pointerId, clientX, clientY }: PointerEvent) => {
    const { left, width } = field.getBoundingClientRect();
    const seat = clientX < left + width / 2 ? second : first;
    if (!fingers.has(seat)) fingers.set(seat, { id: pointerId, x: clientX, y: clientY });
  };
  const seatOf = (pointerId: number) => Array.from(fingers.keys()).find((seat) => fingers.get(seat)?.id === pointerId);
  const swipe = ({ pointerId, clientX, clientY }: PointerEvent) => {
    const seat = seatOf(pointerId);
    const from = seat !== undefined && fingers.get(seat);
    if (!from) return;
    const [dx, dy] = [clientX - from.x, clientY - from.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    turn(seat, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    // The finger can go on to the next turn without leaving the screen
    fingers.set(seat, { id: pointerId, x: clientX, y: clientY });
  };
  const lift = ({ pointerId }: PointerEvent) => {
    const seat = seatOf(pointerId);
    if (seat !== undefined) fingers.delete(seat);
  };

  document.addEventListener('keydown', press);
  document.addEventListener('keyup', release);
  window.addEventListener('blur', releaseAll);
  field.addEventListener('pointerdown', touch);
  field.addEventListener('pointermove', swipe);
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);
  return () => {
    document.removeEventListener('keydown', press);
    document.removeEventListener('keyup', release);
    window.removeEventListener('blur', releaseAll);
    field.removeEventListener('pointerdown', touch);
    field.removeEventListener('pointermove', swipe);
    window.removeEventListener('pointerup', lift);
    window.removeEventListener('pointercancel', lift);
  };
}
