'use client';
import { useState } from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import Crest from '@/components/Crest/Crest';
import { arenaText, styleText } from '@/lib/game/arsenal';
import usePageData from '@/lib/pageData';
import { t } from '@/lib/text';
import type { RoomState } from '@/lib/trails/types';
import styles from './Room.module.css';

interface Friend {
  user: { id: number; username: string; image_url: string | null; is_online: number };
  is_accepted: boolean;
}

interface Props {
  room: RoomState;
  send: (message: Record<string, unknown>) => void;
}

const PLACES = 4;

/* Where friends gather. Only the host can invite and start. */
export default function Room({ room, send }: Props) {
  const isHost = room.host === room.you;
  const isReady = room.members.length > 1;

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">{t(isHost ? 'trails.room.title' : 'trails.room.guest')}</h1>
        <Link href="/game?mode=trails" className="button quiet">
          {t('trails.room.leave')}
        </Link>
      </div>
      <p className={styles.note}>
        {arenaText(room.arena).name}, {styleText(room.style).name}.{' '}
        {room.style === 'arcade' ? t(`trails.arena.${room.arena}`) : t('trails.style.classic')}
      </p>
      <ol className={styles.places}>
        {Array.from({ length: PLACES }, (_, index) => {
          const member = room.members[index];
          return (
            <li key={member?.id ?? `free-${index}`} className={member ? undefined : styles.free}>
              {member ? (
                <>
                  <Crest src={member.image_url} gold={member.id === room.host} className={styles.crest} />
                  <strong className="truncate">{member.name}</strong>
                  <span className={styles.note}>{member.id === room.host && t('trails.room.host')}</span>
                </>
              ) : (
                t('trails.room.free')
              )}
            </li>
          );
        })}
      </ol>
      {isHost && (
        <>
          <div className={styles.start}>
            <button type="button" className="button hero" disabled={!isReady} onClick={() => send({ action: 'start' })}>
              {t('trails.room.start')}
            </button>
            {!isReady && <span className={styles.note}>{t('trails.room.needs')}</span>}
          </div>
          <Friends room={room} send={send} />
        </>
      )}
    </div>
  );
}

function Friends({ room, send }: Props) {
  const { data } = usePageData<{ friends: Friend[] }>('friends');
  const [invited, setInvited] = useState<number[]>([]);
  const isHere = (id: number) => room.members.some((member) => member.id === id);
  const friends = (data?.friends ?? [])
    .filter(({ is_accepted, user }) => is_accepted && !isHere(user.id))
    .sort((a, b) => Number(b.user.is_online > 0) - Number(a.user.is_online > 0));

  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">{t('trails.room.invite')}</h2>
      </div>
      {data && friends.length === 0 && (
        <p className="empty">
          {t('trails.room.noFriends')} <Link href="/rankings">{t('trails.room.noFriendsLink')}</Link>
        </p>
      )}
      <ul className={styles.friends}>
        {friends.map(({ user }) => (
          <li key={user.id}>
            <Avatar src={user.image_url} width={40} height={40} />
            <span className="truncate">{user.username}</span>
            {user.is_online > 0 && <span className={styles.online}>{t('trails.room.online')}</span>}
            <button
              type="button"
              className="button quiet small"
              disabled={invited.includes(user.id)}
              onClick={() => {
                send({ action: 'invite', username: user.username });
                setInvited((old) => [...old, user.id]);
              }}
            >
              {t(invited.includes(user.id) ? 'trails.room.invited' : 'trails.room.inviteOne')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
