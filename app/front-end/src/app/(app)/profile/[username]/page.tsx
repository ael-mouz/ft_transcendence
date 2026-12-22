'use client';

import { ComponentProps, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Dropdown from 'react-bootstrap/Dropdown';
import { RxDotsVertical } from 'react-icons/rx';
import { toast } from 'react-toastify';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import ProfileView from '@/components/profileView';
import { useGlobalContext } from '@/components/webSocket';
import api from '@/lib/api';
import { errorFor } from '@/lib/errors';
import usePageData from '@/lib/pageData';
import challenge from '@/lib/game/challenge';
import { t } from '@/lib/text';

/** What the player is to you. "unavailable" means that they blocked you. */
type Relation = 'self' | 'none' | 'sent' | 'received' | 'friend' | 'blocked' | 'unavailable';

type PlayerProfile = ComponentProps<typeof ProfileView>['profile'] & { relation: Relation; is_online: number };

export default function PlayerPage({ params }: { params: { username: string } }) {
  const username = decodeURIComponent(params.username);
  const router = useRouter();
  const { socket } = useGlobalContext();
  const {
    data: profile,
    status,
    failed,
    reload,
  } = usePageData<PlayerProfile>(`profile/${encodeURIComponent(username)}`);

  // The player may answer a request or come online while you are looking
  useEffect(() => {
    socket?.addEventListener('message', reload);
    return () => socket?.removeEventListener('message', reload);
  }, [socket, reload]);

  const act = async (path: string, done: string) => {
    const { ok } = await api(path, 'POST', { username });
    if (ok) toast.success(done);
    else toast.error('That did not work. Reload the page and try again.');
    reload();
  };

  // The back end answers 400 for a player who doesn't exist
  if (status === 400 || status === 404)
    return (
      <ErrorScreen
        code="404"
        message={t('stats.noPlayer', { name: username })}
        link={{ href: '/leaderboard', label: t('error.players') }}
      />
    );
  if (status === 410)
    return (
      <ErrorScreen
        code="404"
        message={t('privacy.deletedPlayer')}
        link={{ href: '/leaderboard', label: t('error.players') }}
      />
    );
  if (failed) return <ErrorScreen code={errorFor(status)} />;
  if (!profile) return <Loader size="page" label="Loading this profile" />;

  const { relation } = profile;
  const online = profile.is_online > 0;
  const block = () => act('friends-block', `${username} is blocked.`);
  const decline = (message: string) => () => act('friends-remove', message);

  return (
    <ProfileView
      profile={profile}
      actions={
        <>
          {relation === 'self' && (
            <Link href="/profile" className="button">
              Your profile
            </Link>
          )}
          {relation === 'none' && (
            <button type="button" className="button" onClick={() => act('friends-add', 'Friend request sent.')}>
              Add friend
            </button>
          )}
          {relation === 'sent' && (
            <>
              <button type="button" className="button" disabled>
                Request sent
              </button>
              <button type="button" className="button quiet" onClick={decline('Friend request cancelled.')}>
                Cancel request
              </button>
            </>
          )}
          {relation === 'received' && (
            <>
              <button
                type="button"
                className="button"
                onClick={() => act('friends-accept', `${username} is now your friend.`)}
              >
                Accept request
              </button>
              <button type="button" className="button quiet" onClick={decline('Friend request declined.')}>
                Decline
              </button>
            </>
          )}
          {relation === 'friend' && (
            <>
              <button
                type="button"
                className="button"
                disabled={!online}
                onClick={() => challenge(profile.id, router.push)}
              >
                {online ? 'Challenge' : 'Offline'}
              </button>
              <button
                type="button"
                className="button quiet"
                onClick={() => router.push(`/chat?username=${encodeURIComponent(username)}`)}
              >
                Message
              </button>
              <Dropdown>
                <Dropdown.Toggle
                  as="button"
                  type="button"
                  bsPrefix="icon-button"
                  aria-label={`More options for ${username}`}
                >
                  <RxDotsVertical />
                </Dropdown.Toggle>
                <Dropdown.Menu popperConfig={{ strategy: 'fixed' }}>
                  <Dropdown.Item onClick={decline(`${username} is no longer your friend.`)}>
                    Remove friend
                  </Dropdown.Item>
                  <Dropdown.Item onClick={block}>Block</Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </>
          )}
          {relation === 'blocked' && (
            <button
              type="button"
              className="button quiet"
              onClick={() => act('friends-unblock', `${username} is unblocked.`)}
            >
              Unblock
            </button>
          )}
          {relation === 'unavailable' && <span>This player can’t be contacted.</span>}
        </>
      }
    />
  );
}
