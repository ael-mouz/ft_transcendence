'use client';
import { FaUserFriends } from 'react-icons/fa';
import { IoMenu } from 'react-icons/io5';
import Offcanvas from 'react-bootstrap/Offcanvas';
import React, { createContext, useCallback, useContext, useState, useEffect, useMemo, useRef } from 'react';
import SideBar from './sideBar';
import RightBar from './rightBar';
import SrightBar from './srightBar';
import styles from './styles/mainContainer.module.css';
import InviteFriend from './inviteFriend';
import { useGlobalContext } from './webSocket';
import { useSignedIn } from '@/lib/signedIn';
import Wordmark from '@/components/Wordmark/Wordmark';
import Loader from '@/components/Loader/Loader';
import Cookies from 'js-cookie';
import { serverUnreachable, sessionExpired } from '@/utils/notify';
import { usePathname, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { t } from '@/lib/text';
import { partyOf } from '@/lib/party';
import { notificationText } from '@/lib/serverWords';
import { isServerPage } from '@/lib/serverPages';
import { showInvitation } from '@/components/InviteToast/InviteToast';

interface FriendSocket {
  id: number;
  username: string;
  image_url: string;
  connected: boolean;
}

interface User {
  id: number;
  username: string;
  image_url: string;
  is_online: number;
}

interface UserNotification {
  id: number;
  username: string;
}

interface Notification {
  notification_id: number;
  image_url: string;
  message: string;
  title: string;
  link: string;
  count: number;
  is_chat_notif: boolean;
  is_friend_notif: boolean;
  is_tourn_notif: boolean;
  is_match_notif: boolean;
  action_by: string;
}

interface Friend {
  user: User;
  is_accepted: boolean;
}

interface ApiData {
  id: number;
  username: string;
  friends: Friend[];
}

const RefreshFrameContext = createContext(() => {});

/** Loads the player's picture, friends and notifications again, after a change made on a page. */
export const useRefreshFrame = () => useContext(RefreshFrameContext);

const FriendsContext = createContext<{ me: User | null; friends: FriendSocket[] }>({ me: null, friends: [] });

/** The player, and their friends with who is online. "me" is null until they are loaded. */
export const useFriends = () => useContext(FriendsContext);

export default function MainContainer({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [show, setShow] = useState<boolean>(false);
  const [showSide, setShowSide] = useState<boolean>(false);
  const [friendModal, setFriendModal] = useState<boolean>(false);
  const handleClose = () => setShow(false);
  const toggleShow = () => setShow((s) => !s);
  const handleToggle = () => setShowSide(false);
  const showToggle = () => setShowSide(true);
  const [webSocketNotifications, setWebSocketNotifications] = useState<Notification[]>([]);
  const [userStatus, setUserStatus] = useState<User[]>([]);
  const { socket, connections } = useGlobalContext();
  const signedIn = useSignedIn();
  const [refreshes, setRefreshes] = useState(0);
  const refresh = useCallback(() => setRefreshes((count) => count + 1), []);
  const [friendsfetched, setFriendsFetched] = useState<FriendSocket[]>([]);
  const [notificationFetch, setNotificationFetch] = useState<Notification[]>([]);
  const [userData, setuserData] = useState<User>({
    id: 0,
    username: '',
    image_url: '',
    is_online: 0,
  });

  useEffect(() => {
    if (socket == null) return;
    socket.onmessage = (event: any) => {
      const data = JSON.parse(event.data);
      switch (data.type) {
        case 'notification':
          setWebSocketNotifications((prevNotifications: any) => [...prevNotifications, data]);
          // Chat messages only count on the bell, so a conversation doesn't fill the screen
          const party = partyOf(data.link);
          if (party) showInvitation(party, data, (link) => router.push(link));
          else if (data.title) {
            toast.info(t('notification.toast', { ...notificationText(data) }), {
              onClick: () => router.push(data.link),
            });
          }
          break;
        case 'user_status':
          setUserStatus((prevUser: any) => [...prevUser, userData]);
      }
    };
    return () => {
      socket.onmessage = null;
    };
  }, [socket]);
  useEffect(() => {
    if (friendModal || !signedIn) return;
    // An older answer can arrive after a newer one
    let isCurrent = true;
    const fetchRightBarData = async () => {
      const access = Cookies.get('access');
      if (access) {
        try {
          const csrftoken = Cookies.get('csrftoken') || '';
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/friends`, {
            headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
          });
          if (response.ok) {
            const data = await response.json();
            if (!isCurrent) return;
            const transformedData = data.friends
              .filter((friend: Friend) => friend.is_accepted == true)
              .map((friend: Friend) => ({
                id: friend.user.id,
                username: friend.user.username,
                image_url: friend.user.image_url,
                connected: friend.user.is_online > 0 ? true : false,
              }));
            setFriendsFetched(transformedData);
            setuserData({ id: data.id, username: data.username, image_url: data.image_url, is_online: 1 });
          } else if (response.status === 401) {
            sessionExpired();
          } else {
            serverUnreachable();
          }
        } catch (error) {
          // console.error(`Error: ${error}`);
        }
      }
    };
    fetchRightBarData();
    const fetchNotifications = async () => {
      const access = Cookies.get('access');
      if (access) {
        try {
          const csrftoken = Cookies.get('csrftoken') || '';
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/notifications`, {
            headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
          });
          if (response.ok) {
            const data = await response.json();
            if (!isCurrent) return;
            const notificationFetch = data.notifications.map((notification: Notification) => ({
              notification_id: notification.notification_id,
              message: notification.message,
              image_url: notification.image_url,
              title: notification.title,
              link: notification.link,
              count: notification.count,
              is_chat_notif: notification.is_chat_notif,
              is_friend_notif: notification.is_friend_notif,
              is_tourn_notif: notification.is_tourn_notif,
              is_match_notif: notification.is_match_notif,
              action_by: notification.action_by,
            }));
            setNotificationFetch(notificationFetch);
          } else if (response.status === 401) {
            sessionExpired();
          } else {
            // console.error(`An unexpected error happened ${response.status}`);
          }
        } catch (error) {
          // console.error(`Error: ${error}`);
        }
      }
    };
    fetchNotifications();
    return () => {
      isCurrent = false;
    };
  }, [webSocketNotifications, userStatus, friendModal, signedIn, connections, refreshes]);

  // A new page starts at its beginning for the keyboard and for screen readers too
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (!main.current?.contains(document.activeElement)) main.current?.focus({ preventScroll: true });
  }, [pathname]);

  const people = useMemo(
    () => ({ me: userData.id ? userData : null, friends: friendsfetched }),
    [userData, friendsfetched],
  );

  const memoizedSideBar = useMemo(() => <SideBar />, []);

  const memorizedSrightBar = useMemo(
    () => (
      <SrightBar
        webSocketNotifications={webSocketNotifications}
        notifications_data={notificationFetch}
        userdata={userData}
        friends_data={friendsfetched}
        setfriendModal={() => setFriendModal(true)}
        toggleShow={toggleShow}
      />
    ),
    [webSocketNotifications, notificationFetch, userData, friendsfetched, toggleShow],
  );

  const memorizedRightBar = useMemo(
    () => (
      <RightBar
        webSocketNotifications={webSocketNotifications}
        notifications_data={notificationFetch}
        userdata={userData}
        friends_data={friendsfetched}
        setfriendModal={() => setFriendModal(true)}
        show={show}
        setShow={setShow}
        handleClose={handleClose}
        toggleShow={toggleShow}
      />
    ),
    [webSocketNotifications, notificationFetch, userData, friendsfetched, setShow, handleClose, toggleShow],
  );

  return (
    <div className={styles.shell}>
      <a
        href="#main"
        className="button small skip-link"
        onClick={(event) => {
          // The address keeps what it has after "?"
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {t('access.skip')}
      </a>
      <header className={styles.topbar}>
        <button type="button" className="icon-button" aria-label={t('nav.openMenu')} onClick={showToggle}>
          <IoMenu />
        </button>
        <Wordmark />
        <button type="button" className="icon-button" aria-label={t('nav.openFriends')} onClick={toggleShow}>
          <FaUserFriends />
        </button>
      </header>
      <div className={styles.sidebar}>{memoizedSideBar}</div>
      <main id="main" ref={main} tabIndex={-1} className={styles.main}>
        <RefreshFrameContext.Provider value={refresh}>
          <FriendsContext.Provider value={people}>
            {signedIn || isServerPage(pathname) ? children : <Loader size="page" />}
          </FriendsContext.Provider>
        </RefreshFrameContext.Provider>
      </main>
      <aside className={styles.rail} aria-label={t('friends.title')}>
        {memorizedSrightBar}
      </aside>
      <Offcanvas
        className={styles.menu}
        show={showSide}
        placement="start"
        onHide={handleToggle}
        aria-label={t('nav.menu')}
      >
        <SideBar expanded onNavigate={handleToggle} />
      </Offcanvas>
      {memorizedRightBar}
      <InviteFriend show={friendModal} close={() => setFriendModal(false)} />
    </div>
  );
}
