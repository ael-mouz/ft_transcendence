'use client';
import { Rally } from '@/components/Loader/Loader';
import React, { useEffect, useState } from 'react';
import Web_Socket from '@/components/webSoket/WebSocketTournament';
import Cookies from 'js-cookie';
import PlayerCard from '@/components/PlayerCard/PlayerCard';
import PongGame from '@/components/PongGame/PongGame';
import { usePathname } from 'next/navigation';
import TournamentLobby from '../(tournamet-lobby)/TournamentLobby';
import TouchControls from '@/components/TouchControls/TouchControls';
import Link from 'next/link';
import { t } from '@/lib/text';
import styles from '@/app/(app)/game/game.module.css';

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

const TournamentPage: React.FC = () => {
  const pathname = usePathname();
  const id = pathname.split('/').pop();
  const access = Cookies.get('access');
  const { webSocket, gameState, connectionInfo, countDown, scores, result, filteredTournamentData, winner } =
    Web_Socket(`${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/pingpong/tournament/${id}/?token=${access}&watch=false`);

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
        boxShadowsWinner: false,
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
        boxShadowsWinner: false,
      },
    ]);
  }, [connectionInfo]);

  return (
    <div className={styles.arena}>
      {(gameState === 'TournamentLobby' || gameState === 'winnerpage' || gameState === 'lobby') && (
        <>
          <TournamentLobby {...filteredTournamentData} />
          {gameState === 'lobby' && (
            <div className={styles.overlay} role="status">
              <Rally />
              <p className={styles.overlayTitle}>Finding opponent</p>
              <p className={styles.note}>You play when your bracket match is ready.</p>
            </div>
          )}
          {gameState === 'winnerpage' && (
            <div className={styles.overlay}>
              <p className={`${styles.overlayTitle} ${styles.victory}`}>Champion</p>
              <PlayerCard {...winner} />
              <Link href="/game/Tournament" className="button">
                Back to tournaments
              </Link>
            </div>
          )}
        </>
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
                <p className={styles.note}>Back to the bracket in a moment.</p>
              </div>
            )}
            {gameState === 'loser' && (
              <div className={styles.overlay} role="status">
                <p className={`${styles.overlayTitle} ${styles.defeat}`}>Defeat</p>
                {result?.recordId && (
                  <div className={styles.actions}>
                    <Link href={`/match/${result.recordId}`} className="button quiet">
                      {t('stats.match.summary')}
                    </Link>
                  </div>
                )}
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

export default TournamentPage;
