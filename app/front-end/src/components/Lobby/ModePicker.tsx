import { Mode, modes } from '@/lib/party';
import { t } from '@/lib/text';
import styles from './ModePicker.module.css';

interface Props {
  available: Mode[];
  chosen: Mode;
  /** How many are in the party. Modes for fewer can't be chosen. */
  players: number;
  /** Only the host of a party chooses. */
  isLocked: boolean;
  onChoose: (mode: Mode) => void;
}

const sizeText = (size: number) => (size === 1 ? t('lobby.fitsOne') : t('lobby.fits', { count: size }));

export default function ModePicker({ available, chosen, players, isLocked, onChoose }: Props) {
  return (
    <fieldset className={`${styles.modes} ${isLocked ? styles.locked : ''}`} disabled={isLocked}>
      <legend className="visually-hidden">{t('lobby.modes')}</legend>
      {available.map((mode) => {
        const { size, image, focus } = modes[mode];
        const isFull = players > size;
        return (
          <label
            key={mode}
            className={styles.mode}
            title={isFull ? sizeText(size) : undefined}
            data-hover-sound={isLocked || isFull ? undefined : true}
          >
            <input
              type="radio"
              name="lobby-mode"
              value={mode}
              checked={mode === chosen}
              disabled={isFull}
              onChange={() => onChoose(mode)}
              data-sound="select"
            />
            <img src={image} alt="" style={{ objectPosition: focus }} />
            <span className={styles.label}>
              <strong>{t(`lobby.mode.${mode}.name`)}</strong>
              <span>{isFull ? sizeText(size) : t(`lobby.mode.${mode}.text`)}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
