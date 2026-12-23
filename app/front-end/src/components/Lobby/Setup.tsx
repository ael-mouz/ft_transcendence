import {
  ArenaId,
  arenaIds,
  arenaRule,
  arenas,
  arenaText,
  Style,
  styles as matchStyles,
  styleText,
} from '@/lib/game/arsenal';
import type { Mode } from '@/lib/party';
import { modes } from '@/lib/party';
import { t } from '@/lib/text';
import styles from './Setup.module.css';

const rivals = ['online', 'computer'] as const;

/** Who to play against in air hockey, for a player without a party. */
export type Against = (typeof rivals)[number];

/** Where a match of air hockey starts. */
export const hockeyAddress = (against: Against) =>
  `${modes.hockey.href}${against === 'computer' ? '?with=computer' : ''}`;

interface Props {
  mode: Mode;
  style: Style;
  arena: ArenaId | null;
  onChoose: (change: { style?: Style; arena?: ArenaId | null }) => void;
  /** Null when there is nothing to choose: the party is who you play against. */
  against: Against | null;
  onChooseAgainst: (against: Against) => void;
  /** Only the host of a party can change it. */
  isLocked: boolean;
  /** Who the match is with. */
  text: string | null;
  /** The button to play. */
  children: React.ReactNode;
}

/** What to play: the style and the arena of the next match, beside the banners of who plays it. */
export default function Setup(props: Props) {
  const { mode, style, arena, onChoose, against, onChooseAgainst, isLocked, text, children } = props;

  const rule = () => {
    if (style === 'classic') return t('matchChoice.lookOnly');
    if (!arena) return t('matchChoice.anyText');
    return arenaRule(arena, mode === 'hockey' ? 'hockey' : 'pong');
  };

  return (
    <div className={styles.setup}>
      <h2 className={styles.name}>{t(`lobby.mode.${mode}.name`)}</h2>
      <p className={styles.text}>{text}</p>

      {against && <AgainstChoice against={against} onChoose={onChooseAgainst} />}

      <fieldset className="segments" disabled={isLocked}>
        <legend className="visually-hidden">{t('matchChoice.style')}</legend>
        {matchStyles.map((id) => (
          <label key={id}>
            <input type="radio" name="match-style" checked={style === id} onChange={() => onChoose({ style: id })} />
            {styleText(id).name}
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.arenas} disabled={isLocked}>
        <legend className="visually-hidden">{t('matchChoice.arena')}</legend>
        {[null, ...arenaIds].map((id) => (
          <label
            key={id ?? 'any'}
            className={styles.arena}
            style={{ '--glow': id ? arenas[id].glow : 'var(--gold)' } as React.CSSProperties}
          >
            <input type="radio" name="match-arena" checked={arena === id} onChange={() => onChoose({ arena: id })} />
            <span>{id ? arenaText(id).name : t('matchChoice.any')}</span>
          </label>
        ))}
      </fieldset>
      <p className={styles.rule}>{rule()}</p>

      {children}
    </div>
  );
}

interface AgainstProps {
  against: Against;
  onChoose: (against: Against) => void;
}

/* The level of the computer is chosen on the page of the match, as in Pong. */
function AgainstChoice({ against, onChoose }: AgainstProps) {
  return (
    <fieldset className="segments">
      <legend className="visually-hidden">{t('lobby.against.label')}</legend>
      {rivals.map((id) => (
        <label key={id}>
          <input type="radio" name="against" checked={against === id} onChange={() => onChoose(id)} />
          {t(`lobby.against.${id}`)}
        </label>
      ))}
    </fieldset>
  );
}
