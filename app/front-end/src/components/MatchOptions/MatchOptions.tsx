import { ArenaId, arenaIds, arenaText, arenas, styleText, styles as matchStyles } from '@/lib/game/arsenal';
import { useMatchChoice } from '@/lib/game/matchChoice';
import { t } from '@/lib/text';
import styles from './MatchOptions.module.css';

const look = (arena: ArenaId) => {
  const { background, table, glow, accent } = arenas[arena];
  return { '--sky': background, '--table': table ?? '#212437', '--glow': glow, '--accent': accent };
};

/* Chooses the style and the arena of the next match. */
export default function MatchOptions() {
  const [{ style, arena }, choose] = useMatchChoice();

  return (
    <section className={`panel ${styles.options}`} aria-labelledby="match-setup">
      <h2 id="match-setup" className="panel-title">
        {t('matchChoice.title')}
      </h2>
      <fieldset className={styles.group}>
        <legend>{t('matchChoice.style')}</legend>
        <div className={styles.styles}>
          {matchStyles.map((id) => (
            <label key={id} className={styles.choice}>
              <input type="radio" name="match-style" checked={style === id} onChange={() => choose({ style: id })} />
              <strong>{styleText(id).name}</strong>
              <span>{styleText(id).text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>{t('matchChoice.arena')}</legend>
        <div className={styles.arenas}>
          <label className={styles.choice}>
            <input type="radio" name="match-arena" checked={!arena} onChange={() => choose({ arena: null })} />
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
              <input type="radio" name="match-arena" checked={arena === id} onChange={() => choose({ arena: id })} />
              <i className={styles.table} aria-hidden />
              <strong>{arenaText(id).name}</strong>
              <span>{style === 'arcade' ? arenaText(id).rule : t('matchChoice.lookOnly')}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className={styles.note}>{t('matchChoice.online')}</p>
    </section>
  );
}
