'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CharacterSelect from '@/components/MatchScreens/CharacterSelect';
import MatchResult from '@/components/MatchScreens/MatchResult';
import VersusIntro, { Fighter } from '@/components/MatchScreens/VersusIntro';
import PracticeMatch, { ComputerLevel } from '@/components/PongGame/PracticeMatch';
import gameStyles from '@/app/(app)/game/game.module.css';
import api from '@/lib/api';
import { favourite } from '@/lib/game/characters';
import { useMatchChoice } from '@/lib/game/matchChoice';
import type { MatchResult as Result, Scores } from '@/lib/game/messages';
import { t } from '@/lib/text';
import useStep from '@/lib/useStep';
import styles from './Computer.module.css';

const levels: { level: ComputerLevel; title: string; text: string }[] = [
  {
    level: 'easy',
    title: 'Rookie',
    text: 'A slow ball and an opponent who often misses. Good for learning the table.',
  },
  { level: 'medium', title: 'Contender', text: 'A regular match. It reads the ball, but it can be caught out.' },
  { level: 'hard', title: 'Overdrive', text: 'A fast ball and an opponent who rarely gives a point away.' },
];

const computer = { name: 'Computer', image: '/assets/images/players/player-4.jpg', character: 'nulla' };

interface Props {
  /** A visitor without an account. They start right away against the easiest computer. */
  isGuest?: boolean;
}

export default function Computer({ isGuest = false }: Props) {
  const router = useRouter();
  const [me, setMe] = useState({
    name: isGuest ? t('guest.you') : 'You',
    image: '/assets/images/gameProfiles/default_profile.png',
  });
  const { step, round, go: goTo } = useStep<'level' | 'character' | 'versus' | 'match'>(isGuest ? 'versus' : 'level');
  const [level, setLevel] = useState<ComputerLevel>(isGuest ? 'easy' : 'medium');
  const [character, setCharacter] = useState<string | null>(() => (isGuest ? favourite() : null));
  // A classic match has no characters
  const [{ style, arena }] = useMatchChoice();
  const isArcade = style === 'arcade';
  const [end, setEnd] = useState<{ result: Result; scores: Scores } | null>(null);

  useEffect(() => {
    if (isGuest) return;
    api<{ username: string; image_url: string | null }>('profile').then(({ ok, data }) => {
      if (ok && data) setMe((old) => ({ name: data.username, image: data.image_url || old.image }));
    });
  }, []);

  const go = (next: typeof step) => {
    setEnd(null);
    goTo(next);
  };

  const fighters: [Fighter, Fighter] = [
    { name: me.name, imageUrl: me.image, character: isArcade ? character : null },
    {
      name: computer.name,
      imageUrl: computer.image,
      character: isArcade ? computer.character : null,
      note: levels.find(({ level: value }) => value === level)?.title,
    },
  ];

  if (step === 'level')
    return (
      <div className="page">
        <div className="page-head">
          <h1 className="page-title">Play the computer</h1>
          <button type="button" className="button quiet" onClick={() => router.push(isGuest ? '/' : '/game')}>
            Back
          </button>
        </div>
        <div className={styles.layout}>
          <img className={styles.portrait} src={computer.image} alt="" />
          <div className={styles.levels}>
            {levels.map(({ level: value, title, text }) => (
              <button
                key={value}
                type="button"
                className={`panel ${styles.level}`}
                onClick={() => {
                  setLevel(value);
                  go(isArcade ? 'character' : 'versus');
                }}
              >
                <strong>{title}</strong>
                <span>{text}</span>
              </button>
            ))}
            <p className={`by-touch ${styles.note}`}>{t('touch.practice')}</p>
            <p className={`by-key ${styles.note}`}>
              Move with <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd>, and pause with <kbd>Space</kbd>. These
              matches are practice, so they don’t change your level or rank.
            </p>
          </div>
        </div>
      </div>
    );

  if (step === 'character')
    return (
      <CharacterSelect chosen={character} onChoose={setCharacter} onLock={() => go('versus')}>
        <button type="button" className="button quiet" data-sound="back" onClick={() => go('level')}>
          {t('match.found.back')}
        </button>
      </CharacterSelect>
    );

  if (step === 'versus') return <VersusIntro fighters={fighters} arena={arena} style={style} />;

  return (
    <div className={gameStyles.arena}>
      <div className={gameStyles.fill}>
        <PracticeMatch
          key={round}
          isGuest={isGuest}
          match={{ mode: 'computer', level }}
          characters={isArcade ? [character!, computer.character] : undefined}
          players={[
            { name: me.name, imageUrl: me.image },
            { name: computer.name, imageUrl: computer.image },
          ]}
          onEnd={(result, scores) => setEnd({ result, scores })}
        />
      </div>
      {end && (
        <MatchResult
          won={end.result.winnerSeat === 1}
          fighters={fighters}
          score={[end.scores.user1, end.scores.user2]}
          summary={end.result.summary}
          note={t(isGuest ? 'guest.practice' : 'match.result.practice')}
        >
          {isGuest && (
            <Link href="/sign-up" className="button hero">
              {t('guest.createAccount')}
            </Link>
          )}
          <button type="button" className={`button ${isGuest ? '' : 'hero'}`} onClick={() => go('match')}>
            {t('match.result.playAgain')}
          </button>
          {isArcade && (
            <button type="button" className="button quiet" onClick={() => go('character')}>
              {t('match.result.changeCharacter')}
            </button>
          )}
          <button type="button" className="button quiet" onClick={() => go('level')}>
            {t('match.result.changeLevel')}
          </button>
          {end.result.recordId && (
            <Link href={`/match/${end.result.recordId}`} className="button quiet">
              {t('stats.match.summary')}
            </Link>
          )}
          {isGuest && (
            <Link href="/" className="button quiet" data-sound="back">
              {t('guest.home')}
            </Link>
          )}
        </MatchResult>
      )}
    </div>
  );
}
