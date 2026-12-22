import { IoCaretBack, IoCaretDown, IoCaretForward, IoCaretUp, IoPause } from 'react-icons/io5';
import styles from './TouchControls.module.css';

interface Props {
  /** Keys that move the paddle, as KeyboardEvent codes. */
  keys: 'ArrowUp ArrowDown' | 'ArrowLeft ArrowRight';
}

const icons = { ArrowUp: IoCaretUp, ArrowDown: IoCaretDown, ArrowLeft: IoCaretBack, ArrowRight: IoCaretForward };
const labels = { ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };

const press = (type: 'keydown' | 'keyup', code: string) =>
  document.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));

/** On-screen buttons for touch screens. They press the same keys as a keyboard. */
export default function TouchControls({ keys }: Props) {
  const [first, second] = keys.split(' ') as (keyof typeof icons)[];

  const move = (code: keyof typeof icons) => {
    const Icon = icons[code];
    const release = () => press('keyup', code);
    return (
      <button
        type="button"
        className={styles.move}
        aria-label={labels[code]}
        onPointerDown={() => press('keydown', code)}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        <Icon aria-hidden />
      </button>
    );
  };

  return (
    <div className={styles.controls} data-sound="none">
      {move(first)}
      <button
        type="button"
        className={styles.pause}
        aria-label="Pause or resume"
        onClick={() => {
          press('keydown', 'Space');
          press('keyup', 'Space');
        }}
      >
        <IoPause aria-hidden />
      </button>
      {move(second)}
    </div>
  );
}
