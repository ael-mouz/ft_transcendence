'use client';
import Link from 'next/link';
import { useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { orbIds, orbText } from '@/lib/game/arsenal';
import MatchOptions from '@/components/MatchOptions/MatchOptions';
import { t } from '@/lib/text';
import styles from './styles.module.css';

const modes = [
  {
    href: '/game/RemoteMatchGame',
    title: 'Online match',
    text: 'Get paired with another player who is online now.',
    image: '/assets/images/art/online.jpg',
  },
  {
    href: '/game/Tournament',
    title: 'Tournament',
    text: 'Eight players, single elimination, one champion.',
    image: '/assets/images/art/tournament.jpg',
  },
  {
    href: '/game/Local',
    title: 'Local match',
    text: 'Two players, one keyboard.',
    image: '/assets/images/art/local.jpg',
  },
  {
    href: '/game/Computer',
    title: 'Versus computer',
    text: 'Practice alone, at three levels.',
    image: '/assets/images/players/player-4.jpg',
  },
];

function Rules({ show, onClose }: { show: boolean; onClose: () => void }) {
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
          <dl className={styles.keys}>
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
            In a local tournament, eight players take turns on the same keyboard. An online tournament starts once eight
            players have joined. Both are knockouts: lose a match and you’re out.
          </p>
        </section>
      </Modal.Body>
    </Modal>
  );
}

function ChooseOpponent() {
  const [showRules, setShowRules] = useState(false);

  return (
    <div className={`page ${styles.choose}`}>
      <div className="page-head">
        <h1 className="page-title">Choose your match</h1>
        <button type="button" className="button quiet" onClick={() => setShowRules(true)}>
          Rules and controls
        </button>
      </div>
      <div className={styles.modes}>
        {modes.map(({ href, title, text, image }) => (
          <Link key={href} href={href} className={styles.mode} data-hover-sound data-sound="confirm">
            <img src={image} alt="" />
            <span className={styles.label}>
              <strong>{title}</strong>
              <span>{text}</span>
            </span>
          </Link>
        ))}
      </div>
      <Link href="/game/trails" className={`${styles.mode} ${styles.otherGame}`} data-hover-sound data-sound="confirm">
        <img src="/assets/images/art/trails.jpg" alt="" />
        <span className={styles.label}>
          <strong>{t('trails.name')}</strong>
          <span>{t('trails.pitch')}</span>
        </span>
      </Link>
      <MatchOptions />
      <Rules show={showRules} onClose={() => setShowRules(false)} />
    </div>
  );
}

export default ChooseOpponent;
