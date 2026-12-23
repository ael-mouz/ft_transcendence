'use client';

import Avatar from '@/components/Avatar/Avatar';
import { characterOf } from '@/lib/game/characters';
import styles from './Slab.module.css';

interface Props {
  character?: string | null;
  /** The player's own picture, for a match without characters. */
  picture?: string | null;
  /** Losing drains the color. */
  isDrained?: boolean;
  className?: string;
}

/**
 * A character on a leaning slab of their own color, behind the words of a screen. It fills the nearest positioned
 * element. "--from" and "--to" are where the edge starts at the top and ends at the bottom.
 */
export default function Slab({ character: id, picture, isDrained = false, className = '' }: Props) {
  const character = characterOf(id);

  return (
    <div
      className={`${styles.slab} ${character ? '' : styles.photo} ${isDrained ? styles.drained : ''} ${className}`}
      style={character && ({ '--color': character.color } as React.CSSProperties)}
      aria-hidden
    >
      <div className={styles.fill}>
        <Avatar key={id} className="" src={character ? character.cutout : picture} />
      </div>
    </div>
  );
}
