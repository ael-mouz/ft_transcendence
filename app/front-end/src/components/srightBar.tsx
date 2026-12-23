import { FaUserFriends } from 'react-icons/fa';
import { ImUserPlus } from 'react-icons/im';
import styles from './styles/srightBar.module.css';
import Splayer from './Splayer';
import NotificationMenu from './notificationMenu';
import React from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar/Avatar';
import { preload } from '@/lib/pageData';
import { t } from '@/lib/text';

interface Friend {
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

interface Props {
  webSocketNotifications: any;
  notifications_data: any;
  userdata: User;
  friends_data: any;
  toggleShow: () => void;
  setfriendModal: () => void;
}

export default function SrightBar({
  webSocketNotifications,
  notifications_data,
  userdata,
  toggleShow,
  setfriendModal,
  friends_data,
}: Props) {
  const data = friends_data
    .sort((usr1: any, usr2: any) => {
      if (usr1.connected && !usr2.connected) {
        return -1;
      }
      if (!usr1.connected && usr2.connected) {
        return 1;
      }
      return usr1.id - usr2.id;
    })
    .map((user: Friend, index: number) => (
      <Splayer key={index} nickname={user.username} id={user.id} image={user.image_url} isConnected={user.connected} />
    ));

  return (
    <div className={styles.rail}>
      <Link
        href="/profile"
        prefetch
        className={styles.me}
        title={t('nav.profile')}
        onPointerEnter={() => preload('profile')}
      >
        <Avatar width={48} height={48} src={userdata.image_url} alt={t('nav.profile')} />
      </Link>
      <NotificationMenu notifications={notifications_data} />
      <button
        type="button"
        className="icon-button"
        aria-label={t('nav.openFriends')}
        title={t('friends.title')}
        onClick={toggleShow}
      >
        <FaUserFriends />
      </button>
      <div className={styles.friends}>{data}</div>
      <button
        type="button"
        className="icon-button"
        aria-label={t('friends.addFriend')}
        title={t('friends.addFriend')}
        onClick={setfriendModal}
      >
        <ImUserPlus />
      </button>
    </div>
  );
}
