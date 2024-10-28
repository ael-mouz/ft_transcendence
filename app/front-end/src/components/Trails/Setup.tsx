'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArenaId, arenaIds, arenas, arenaText, Style, styles as matchStyles, styleText } from '@/lib/game/arsenal';
import { t } from '@/lib/text';
import type { Level } from '@/lib/trails/types';
import styles from './Setup.module.css';

const levels: Level[] = ['easy', 'medium', 'hard'];
const rivalCounts = [1, 2, 3];

/* A match on the player's own terms: practice, or a room for friends. */
export default function Setup() {
  const router = useRouter();
  const [arena, setArena] = useState<ArenaId | null>(null);
  const [style, setStyle] = useState<Style>('arcade');
  const [level, setLevel] = useState<Level>('medium');
  const [rivals, setRivals] = useState(1);
  const [guest, setGuest] = useState('');

  const play = (mode: 'computer' | 'local' | 'private', options: Record<string, string> = {}) =>
    router.push(`/game/trails/play?${new URLSearchParams({ mode, style, ...(arena && { arena }), ...options })}`);

  return (
    <section className="panel" aria-labelledby="setup-title">
      <div className="panel-head">
        <h2 className="panel-title" id="setup-title">
          {t('trails.setup.title')}
        </h2>
        <span className={styles.note}>{t('trails.setup.note')}</span>
      </div>

      <fieldset className={styles.group}>
        <legend>{t('trails.setup.arena')}</legend>
        <div className={styles.arenas}>
          {[null, ...arenaIds].map((id) => (
            <label key={id ?? 'any'} className={styles.arena} style={lookOf(id)}>
              <input type="radio" name="arena" checked={arena === id} onChange={() => setArena(id)} />
              <span className={styles.swatch} aria-hidden>
                <i />
              </span>
              <span>{id ? arenaText(id).name : t('trails.setup.any')}</span>
            </label>
          ))}
        </div>
        <p className={styles.note}>
          {style === 'classic'
            ? t('trails.style.classic')
            : arena
              ? t(`trails.arena.${arena}`)
              : t('trails.setup.anyRule')}
        </p>
      </fieldset>

      <div className={styles.choices}>
        <Choice
          label={t('trails.setup.style')}
          options={matchStyles.map((value) => ({ value, name: styleText(value).name }))}
          value={style}
          onChange={setStyle}
        />
        <Choice
          label={t('trails.setup.level')}
          options={levels.map((value) => ({ value, name: t(`trails.level.${value}`) }))}
          value={level}
          onChange={setLevel}
        />
        <Choice
          label={t('trails.setup.rivals')}
          options={rivalCounts.map((value) => ({ value, name: String(value) }))}
          value={rivals}
          onChange={setRivals}
        />
      </div>

      <div className={styles.actions}>
        <button type="button" className="button" onClick={() => play('computer', { level, rivals: String(rivals) })}>
          {t('trails.setup.computer')}
        </button>
        <button type="button" className="button quiet" onClick={() => play('private')}>
          {t('trails.setup.private')}
        </button>
      </div>
      <form
        className={styles.local}
        onSubmit={(event) => {
          event.preventDefault();
          play('local', { guest: guest.trim() || t('trails.setup.guestDefault') });
        }}
      >
        <label className="field">
          <span>{t('trails.setup.guest')}</span>
          <input
            className="text-input"
            maxLength={30}
            placeholder={t('trails.setup.guestDefault')}
            value={guest}
            onChange={(event) => setGuest(event.target.value)}
          />
        </label>
        <button type="submit" className="button quiet">
          {t('trails.setup.local')}
        </button>
      </form>
    </section>
  );
}

const lookOf = (id: ArenaId | null) =>
  ({
    '--floor': id ? arenas[id].table ?? arenas[id].background : 'var(--surface-2)',
    '--glow': id ? arenas[id].glow : 'var(--muted)',
    '--accent': id ? arenas[id].accent : 'var(--text)',
  }) as React.CSSProperties;

interface ChoiceProps<T> {
  label: string;
  options: { value: T; name: string }[];
  value: T;
  onChange: (value: T) => void;
}

function Choice<T extends string | number>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className={styles.group}>
      <legend>{label}</legend>
      <div className={styles.segments}>
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={label} checked={option.value === value} onChange={() => onChange(option.value)} />
            <span>{option.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
