import { useState } from 'react';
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
import type { Level } from '@/lib/trails/types';
import styles from './Setup.module.css';

const levels: Level[] = ['easy', 'medium', 'hard'];
const rivalCounts = [1, 2, 3];

/** Who to play against in air hockey or light trails, for a player without a party. */
export interface Against {
  mode: 'online' | 'computer' | 'local';
  level?: Level;
  rivals?: number;
  guest?: string;
}

/** Where a match of air hockey starts. */
export const hockeyAddress = ({ mode }: Against) =>
  `${modes.hockey.href}${mode === 'computer' ? '?with=computer' : ''}`;

/** Where a match of light trails starts. Strangers ride with the style and the arena that the server chooses. */
export function trailsAddress(against: Against, { style, arena }: { style: Style; arena: ArenaId | null }) {
  if (against.mode === 'online') return modes.trails.href;
  const query = new URLSearchParams({ mode: against.mode, style, ...(arena && { arena }) });
  if (against.mode === 'local') query.set('guest', against.guest?.trim() || t('trails.setup.guestDefault'));
  else {
    query.set('level', against.level ?? 'medium');
    query.set('rivals', String(against.rivals ?? 1));
  }
  return `/game/trails/play?${query}`;
}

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
  const isTrails = mode === 'trails';
  const hasOptions = !isTrails || !against || against.mode !== 'online';

  const rule = () => {
    if (style === 'classic') return t(isTrails ? 'trails.style.classic' : 'matchChoice.lookOnly');
    if (!arena) return t('matchChoice.anyText');
    return isTrails ? t(`trails.arena.${arena}`) : arenaRule(arena, mode === 'hockey' ? 'hockey' : 'pong');
  };

  return (
    <div className={styles.setup}>
      <h2 className={styles.name}>{t(`lobby.mode.${mode}.name`)}</h2>
      <p className={styles.text}>{text}</p>

      {against && <AgainstChoice mode={mode} against={against} onChoose={onChooseAgainst} />}

      {hasOptions && (
        <>
          <fieldset className="segments" disabled={isLocked}>
            <legend className="visually-hidden">{t('matchChoice.style')}</legend>
            {matchStyles.map((id) => (
              <label key={id}>
                <input
                  type="radio"
                  name="match-style"
                  checked={style === id}
                  onChange={() => onChoose({ style: id })}
                />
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
                <input
                  type="radio"
                  name="match-arena"
                  checked={arena === id}
                  onChange={() => onChoose({ arena: id })}
                />
                <span>{id ? arenaText(id).name : t('matchChoice.any')}</span>
              </label>
            ))}
          </fieldset>
          <p className={styles.rule}>{rule()}</p>
        </>
      )}

      {children}
    </div>
  );
}

interface AgainstProps {
  mode: Mode;
  against: Against;
  onChoose: (against: Against) => void;
}

/* The level of a match of air hockey is chosen on its own page, as in Pong. */
function AgainstChoice({ mode: game, against, onChoose }: AgainstProps) {
  const [guest, setGuest] = useState(against.guest ?? '');
  const { mode, level = 'medium', rivals = 1 } = against;
  const isTrails = game === 'trails';
  const choices = isTrails ? (['online', 'computer', 'local'] as const) : (['online', 'computer'] as const);

  return (
    <>
      <fieldset className="segments">
        <legend className="visually-hidden">{t('lobby.trails.against')}</legend>
        {choices.map((id) => (
          <label key={id}>
            <input
              type="radio"
              name="against"
              checked={mode === id}
              onChange={() => onChoose({ mode: id, level, rivals, guest })}
            />
            {t(`lobby.trails.${id}`)}
          </label>
        ))}
      </fieldset>
      {isTrails && mode === 'computer' && (
        <div className={styles.fields}>
          <label className="field">
            <span>{t('trails.setup.level')}</span>
            <select
              className="text-input"
              value={level}
              onChange={(event) => onChoose({ mode, rivals, level: event.target.value as Level })}
            >
              {levels.map((id) => (
                <option key={id} value={id}>
                  {t(`trails.level.${id}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{t('trails.setup.rivals')}</span>
            <select
              className="text-input"
              value={rivals}
              onChange={(event) => onChoose({ mode, level, rivals: Number(event.target.value) })}
            >
              {rivalCounts.map((count) => (
                <option key={count}>{count}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {isTrails && mode === 'local' && (
        <label className="field">
          <span>{t('trails.setup.guest')}</span>
          <input
            className="text-input"
            maxLength={30}
            placeholder={t('trails.setup.guestDefault')}
            value={guest}
            onChange={(event) => {
              setGuest(event.target.value);
              onChoose({ mode, guest: event.target.value });
            }}
          />
        </label>
      )}
    </>
  );
}
