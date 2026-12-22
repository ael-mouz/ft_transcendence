'use client';

import ProfileView from '@/components/profileView';
import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';
import Loader from '@/components/Loader/Loader';

interface MonthlyStats {
  months: string[];
  win: number[];
  lose: number[];
}

interface ProfileData {
  id: number;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  intro: string | null;
  quote: string | null;
  rank: string | null;
  level: number | null;
  score: number | null;
  cover_url: string | null;
  location: string | null;
  total_games: number;
  win_games: number;
  lose_games: number;
  image_url: string | null;
  monthly_stats: MonthlyStats;
}

interface User {
  id: number;
  username: string;
  image_url: string;
}

interface Friend_ {
  user: User;
  is_accepted: boolean;
  is_user_from: boolean;
  blocked: boolean;
}

export default function ({ params }: { params: { username: string } }) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isMissing, setIsMissing] = useState<boolean>(false);
  const [user, setUser] = useState<Friend_ | undefined>(undefined);
  const router = useRouter();

  const fetchProfileData = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/profile${params ? '/' + params.username : ''}`,
          {
            headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
          },
        );

        if (!res.ok) throw new Error('Failed to fetch data');

        const data = await res.json();
        setProfile(data);
      } catch (error) {
        setIsMissing(true);
      }
    } else sessionExpired();
  };

  const fetchUser = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/friends`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) throw new Error('Failed to fetch data');

        const data = await res.json();
        if (!profile) return;
        const transData = data.friends
          .filter((user: Friend_) => user.user.username === profile.username)
          .map((friend: Friend_) => ({
            user: {
              id: friend.user.id,
              username: friend.user.username,
              image_url: friend.user.image_url,
            },
            is_accepted: friend.is_accepted,
            is_user_from: friend.is_user_from,
            blocked: friend.blocked,
          }));
        if (transData) setUser(transData[0]);
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else sessionExpired();
  };

  const fetchUserState = async (api: string, message: string, username: string) => {
    const access = Cookies.get('access');

    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/${api}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${access}`,
            'X-CSRFToken': csrftoken,
          },
          body: JSON.stringify({ username: username }),
        });

        if (!res.ok) {
          if (res.status === 400) return toast.error('That action isn’t allowed.');
          else throw new Error('Failed to fetch data');
        }

        const data = await res.json();
        if (data) {
          if (api === 'friends-remove' || api === 'friends-add') {
            if (api === 'friends-remove' && user) setUser(undefined);
            else {
              setUser({
                user: {
                  id: 0,
                  username: '',
                  image_url: '',
                },
                is_user_from: true,
                is_accepted: false,
                blocked: false,
              });
            }
          } else if (api === 'friends-accept' && user) {
            setUser({
              user: {
                id: user.user.id,
                username: user.user.username,
                image_url: user.user.image_url,
              },
              is_user_from: false,
              is_accepted: true,
              blocked: false,
            });
          }
          toast.success(message);
        }
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else sessionExpired();
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  useEffect(() => {
    fetchUser();
  }, [profile]);

  const button = (label: string, onClick?: () => void, quiet = false) => (
    <button type="button" className={`button ${quiet ? 'quiet' : ''}`} disabled={!onClick} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <>
      {!profile &&
        (isMissing ? (
          <p className="empty">We couldn’t find {params.username}.</p>
        ) : (
          <Loader size="page" label="Loading this profile" />
        ))}
      {profile && (
        <ProfileView
          profile={profile}
          actions={
            user ? (
              user.is_accepted ? (
                <>
                  {button('Message', () => router.push(`/chat?username=${profile.username}`))}
                  {button(
                    'Remove friend',
                    () => fetchUserState('friends-remove', 'Friend removed.', params.username),
                    true,
                  )}
                </>
              ) : user.is_user_from ? (
                button('Request sent')
              ) : (
                button('Accept request', () => fetchUserState('friends-accept', 'Friend added.', params.username))
              )
            ) : (
              button('Add friend', () => fetchUserState('friends-add', 'Friend request sent.', params.username))
            )
          }
        />
      )}
    </>
  );
}
