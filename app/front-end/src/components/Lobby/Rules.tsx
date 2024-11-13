import Modal from 'react-bootstrap/Modal';
import { orbIds, orbText } from '@/lib/game/arsenal';
import { t } from '@/lib/text';
import styles from './Rules.module.css';

export default function Rules({ show, onClose }: { show: boolean; onClose: () => void }) {
  return (
    <Modal show={show} onHide={onClose} centered scrollable size="lg" aria-labelledby="rules-title">
      <Modal.Header closeButton closeVariant="white">
        <Modal.Title id="rules-title" as="h2" className="panel-title">
          Rules and controls
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className={styles.rules}>
        <section>
          <h3>Scoring</h3>
          <p>
            The ball starts in the center and moves on its own. You score when it gets past your opponent’s paddle. The
            first player to reach 7 points wins.
          </p>
        </section>
        <section>
          <h3>Controls</h3>
          <p className="by-touch">{t('rules.touch')}</p>
          <dl className={`by-key ${styles.keys}`}>
            <div>
              <dt>Player 1, local</dt>
              <dd>
                <kbd>↑</kbd> <kbd>↓</kbd>
              </dd>
            </div>
            <div>
              <dt>Player 2, local</dt>
              <dd>
                <kbd>W</kbd> <kbd>S</kbd>
              </dd>
            </div>
            <div>
              <dt>Versus computer</dt>
              <dd>
                <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd>
              </dd>
            </div>
            <div>
              <dt>Online</dt>
              <dd>
                <kbd>←</kbd> <kbd>→</kbd>
              </dd>
            </div>
            <div>
              <dt>{t('rules.attackKeys')}</dt>
              <dd>
                <kbd>Enter</kbd> or <kbd>E</kbd>
              </dd>
            </div>
            <div>
              <dt>Pause or resume</dt>
              <dd>
                <kbd>Space</kbd>
              </dd>
            </div>
          </dl>
        </section>
        <section>
          <h3>{t('rules.arcade')}</h3>
          <p>{t('rules.attacks')}</p>
          <p>{t('rules.orbs')}</p>
          <ul>
            {orbIds.map((id) => (
              <li key={id}>
                {orbText(id).name}: {orbText(id).text}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Pauses</h3>
          <p>
            Pause a local match whenever you like. Online, each player has two pauses per match, and either player can
            resume.
          </p>
        </section>
        <section>
          <h3>Tournaments</h3>
          <p>
            In a local tournament, eight players take turns on the same device. An online tournament starts once eight
            players have joined. Both are knockouts: lose a match and you’re out.
          </p>
        </section>
      </Modal.Body>
    </Modal>
  );
}
