'use client';

import { ComponentProps, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Dropdown from 'react-bootstrap/Dropdown';
import { RxDotsVertical } from 'react-icons/rx';
import { toast } from 'react-toastify';
import Loader from '@/components/Loader/Loader';
import ProfileView from '@/components/profileView';
import { useGlobalContext } from '@/components/webSocket';
import api from '@/lib/api';
import challenge from '@/lib/game/challenge';

/** What the player is to you. "unavailable" means that they blocked you. */
type Relation = 'self' | 'none' | 'sent' | 'received' | 'friend' | 'blocked' | 'unavailable';

type PlayerProfile = ComponentProps<typeof ProfileView>['profile'] & { relation: Relation; is_online: number };

export default function PlayerPage({ params }: { params: { username: string } }) {
  const username = decodeURIComponent(params.username);
  const router = useRouter();
  const { socket } = useGlobalContext();
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    const { ok, status, data } = await api<PlayerProfile>(`profile/${encodeURIComponent(username)}`);
    if (ok) setProfile(data);
    else if (status === 400) setMissing(true);
    else toast.error('This profile could not be loaded. Reload the page to try again.');
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  // The player may answer a request or come online while you are looking
  useEffect(() => {
    socket?.addEventListener('message', load);
    return () => socket?.removeEventListener('message', load);
  }, [socket, load]);

  const act = async (path: string, done: string) => {
    const { ok } = await api(path, 'POST', { username });
    if (ok) toast.success(done);
    else toast.error('That did not work. Reload the page and try again.');
    load();
  };

  if (missing)
    return (
      <div className="page">
        <p className="empty">
          No player is called {username}. <Link href="/leaderboard">See all players</Link>
        </p>
      </div>
    );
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
