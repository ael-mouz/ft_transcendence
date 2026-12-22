'use client';
import { Rally } from '@/components/Loader/Loader';
import React, { useEffect, useState } from 'react';
import Web_Socket from '@/components/webSoket/WebSocket';
import Cookies from 'js-cookie';
import PlayerCard from '@/components/PlayerCard/PlayerCard';
import PongGame from '@/components/PongGame/PongGame';
import TouchControls from '@/components/TouchControls/TouchControls';
import Link from 'next/link';
import { matchChoiceQuery } from '@/lib/game/matchChoice';
import { t } from '@/lib/text';
import styles from '@/app/(app)/game/game.module.css';
import { useSearchParams } from 'next/navigation';

interface Player {
  name: string;
  imageUrl: string;
  stats: {
    win_games: number;
    lose_games: number;
    total_games: number;
    scores: number;
    total_minutes: number;
  };
  index: number;
  boxShadowsWinner: boolean;
}

const RemoteMatchGame: React.FC = () => {
  const searchParams = useSearchParams();
  const room = searchParams.get('room');
  const status = room ? true : false;
  const access = Cookies.get('access');
  const [choice] = useState(() => (typeof window === 'undefined' ? '' : matchChoiceQuery()));
  const { webSocket, gameState, connectionInfo, countDown, scores, result } = Web_Socket(
    `${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/pingpong/?token=${access}&private=${status}&room=${room}&${choice}`,
  );

  const defaultPlayer: Player = {
    name: '',
    imageUrl: '',
    stats: {
      win_games: 0,
      lose_games: 0,
      total_games: 0,
      scores: 0,
      total_minutes: 0,
    },
    index: 0,
    boxShadowsWinner: false,
  };

  const [myProfile, setMyProfile] = useState<Player>(defaultPlayer);
  const [opponents, setOpponents] = useState<Player[]>([defaultPlayer, defaultPlayer]);

  const [waitedLong, setWaitedLong] = useState(false);
  useEffect(() => {
    if (gameState !== 'lobby') return;
    const timer = setTimeout(() => setWaitedLong(true), 10000);
    return () => clearTimeout(timer);
  }, [gameState]);

  useEffect(() => {
    setMyProfile({
      ...myProfile,
      name: connectionInfo.username,
      imageUrl: connectionInfo.user_image,
      stats: {
        win_games: connectionInfo.win_games,
        lose_games: connectionInfo.lose_games,
        total_games: connectionInfo.total_games,
        scores: connectionInfo.scores,
        total_minutes: connectionInfo.total_minutes,
      },
    });

    setOpponents([
      {
        ...defaultPlayer,
        name: connectionInfo.username1,
        imageUrl: connectionInfo.user1_image,
        stats: {
          win_games: connectionInfo.win_games,
          lose_games: connectionInfo.lose_games,
          total_games: connectionInfo.total_games,
          scores: connectionInfo.scores,
          total_minutes: connectionInfo.total_minutes,
        },
        index: 1,
      },
      {
        ...defaultPlayer,
        name: connectionInfo.username2,
        imageUrl: connectionInfo.user2_image,
        stats: {
          win_games: connectionInfo.win_games2,
          lose_games: connectionInfo.lose_games2,
          total_games: connectionInfo.total_games2,
          scores: connectionInfo.scores2,
          total_minutes: connectionInfo.total_minutes2,
        },
        index: 2,
      },
    ]);
  }, [connectionInfo]);

  return (
    <div className={styles.arena}>
      {gameState === 'lobby' && (
        <div className={styles.searching}>
          <PlayerCard {...myProfile} />
          <Rally />
          <p className={styles.overlayTitle} role="status">
            {room ? 'Waiting for your friend' : 'Finding opponent'}
          </p>
          {waitedLong && (
            <p className={styles.note}>
              {room
                ? 'They have a notification with your challenge.'
                : 'Nobody else is looking for a match yet. You can keep waiting or play the computer.'}
            </p>
          )}
          <div className={styles.actions}>
            {waitedLong && !room && (
              <Link href="/game/Computer" className="button">
                Play the computer
              </Link>
            )}
            <Link href="/game" className="button quiet">
              Cancel
            </Link>
          </div>
        </div>
      )}

      {gameState === 'opponentFound' && (
        <>
          <PlayerCard {...opponents[0]} />
          <p className={styles.versus}>VS</p>
          <PlayerCard {...opponents[1]} />
        </>
      )}
      {(gameState === 'load_game' ||
        gameState === 'start_game' ||
        gameState === 'winner' ||
        gameState === 'loser' ||
        gameState === 'pause' ||
        gameState === 'reconnecting') &&
        webSocket && (
          <>
            {gameState === 'load_game' && (
              <div className={styles.overlay} role="status">
                <p className={styles.overlayTitle}>Get ready</p>
              </div>
            )}
            {gameState === 'winner' && (
              <div className={styles.overlay} role="status">
                <p className={`${styles.overlayTitle} ${styles.victory}`}>Victory</p>
                <div className={styles.actions}>
                  <Link href="/game" className="button">
                    Play again
                  </Link>
                  {result?.recordId && (
                    <Link href={`/match/${result.recordId}`} className="button quiet">
                      {t('stats.match.summary')}
                    </Link>
                  )}
                  <Link href="/dashboard" className="button quiet">
                    Home
                  </Link>
                </div>
              </div>
            )}
            {gameState === 'loser' && (
              <div className={styles.overlay} role="status">
                <p className={`${styles.overlayTitle} ${styles.defeat}`}>Defeat</p>
                <div className={styles.actions}>
                  <Link href="/game" className="button">
                    Play again
                  </Link>
                  {result?.recordId && (
                    <Link href={`/match/${result.recordId}`} className="button quiet">
                      {t('stats.match.summary')}
                    </Link>
                  )}
                  <Link href="/dashboard" className="button quiet">
                    Home
                  </Link>
                </div>
              </div>
            )}
            {gameState === 'pause' && (
              <div className={styles.overlay} role="status">
                <p className={styles.overlayTitle}>Paused</p>
                <p className={styles.count}>{countDown}</p>
              </div>
            )}
            {gameState === 'reconnecting' && (
              <div className={styles.overlay} role="status">
                <p className={styles.overlayTitle}>Reconnecting</p>
                <p className={styles.count}>{countDown}</p>
              </div>
            )}
            <PongGame webSocket={webSocket} connectionInfo={connectionInfo} players={opponents} scores={scores} />
            {gameState === 'start_game' && <TouchControls keys="ArrowLeft ArrowRight" />}
          </>
        )}
    </div>
  );
};

export default RemoteMatchGame;
