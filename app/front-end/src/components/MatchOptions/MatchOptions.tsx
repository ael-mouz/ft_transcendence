import { ArenaId, Style, arenaIds, arenaText, arenas, styleText, styles as matchStyles } from '@/lib/game/arsenal';
import { t } from '@/lib/text';
import styles from './MatchOptions.module.css';

const look = (arena: ArenaId) => {
  const { background, table, glow, accent } = arenas[arena];
  return { '--sky': background, '--table': table ?? '#212437', '--glow': glow, '--accent': accent };
};

interface Props {
  style: Style;
  arena: ArenaId | null;
  onChoose: (change: { style?: Style; arena?: ArenaId | null }) => void;
  /** The two games have different rules in the same arenas. */
  isTrails?: boolean;
  /** What else the players should know. */
  note?: string;
  /** Only the host of a party can change it. */
  isLocked?: boolean;
}

/* The style and the arena of the next match. */
export default function MatchOptions({ style, arena, onChoose, isTrails = false, note, isLocked = false }: Props) {
  const ruleOf = (id: ArenaId) => (isTrails ? t(`trails.arena.${id}`) : arenaText(id).rule);

  return (
    <section className={`panel ${styles.options}`} aria-labelledby="match-setup">
      <h2 id="match-setup" className="panel-title">
        {t('lobby.setup')}
      </h2>
      <fieldset className={styles.group} disabled={isLocked}>
        <legend>{t('matchChoice.style')}</legend>
        <div className={styles.styles}>
          {matchStyles.map((id) => (
            <label key={id} className={styles.choice}>
              <input type="radio" name="match-style" checked={style === id} onChange={() => onChoose({ style: id })} />
              <strong>{styleText(id).name}</strong>
              <span>{isTrails ? t(`trails.style.${id}`) : styleText(id).text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={styles.group} disabled={isLocked}>
        <legend>{t('matchChoice.arena')}</legend>
        <div className={styles.arenas}>
          <label className={styles.choice}>
            <input type="radio" name="match-arena" checked={!arena} onChange={() => onChoose({ arena: null })} />
            <i className={styles.any} aria-hidden>
              {arenaIds.map((id) => (
                <b key={id} style={{ background: arenas[id].glow }} />
              ))}
            </i>
            <strong>{t('matchChoice.any')}</strong>
            <span>{t(style === 'classic' ? 'matchChoice.anyClassic' : 'matchChoice.anyText')}</span>
          </label>
          {arenaIds.map((id) => (
            <label key={id} className={styles.choice} style={look(id) as React.CSSProperties}>
              <input type="radio" name="match-arena" checked={arena === id} onChange={() => onChoose({ arena: id })} />
              <i className={styles.table} aria-hidden />
              <strong>{arenaText(id).name}</strong>
              <span>{style === 'arcade' ? ruleOf(id) : t('matchChoice.lookOnly')}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {note && <p className={styles.note}>{note}</p>}
    </section>
  );
}
