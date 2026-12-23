import { IoIosSearch } from 'react-icons/io';
import { IoClose } from 'react-icons/io5';
import { ImUserPlus } from 'react-icons/im';
import Player from './Player';
import NotificationMenu from './notificationMenu';
import Offcanvas from 'react-bootstrap/Offcanvas';
import React, { useState } from 'react';
import styles from './styles/rightBar.module.css';
import Avatar from '@/components/Avatar/Avatar';
import { t } from '@/lib/text';

interface User {
  id: number;
  username: string;
  image_url: string;
  is_online: number;
}

interface Props {
  webSocketNotifications: any;
  friends_data: any;
  notifications_data: any;
  userdata: User;
  show?: boolean;
  setShow: (show: boolean) => void;
  handleClose: () => void;
  toggleShow: () => void;
  setfriendModal: () => void;
}

interface Friend {
  id: number;
  username: string;
  image_url: string;
  connected: boolean;
}

export default function RightBar({
  webSocketNotifications,
  notifications_data,
  userdata,
  friends_data,
  setShow,
  show,
  handleClose,
  toggleShow,
  setfriendModal,
}: Props) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const filteredFriends = friends_data
    .filter((friend: Friend) => friend.username.toLowerCase().startsWith(searchTerm.toLowerCase()))
    .sort((usr1: Friend, usr2: Friend) => {
      if (usr1.connected && !usr2.connected) {
        return -1;
      }
      if (!usr1.connected && usr2.connected) {
        return 1;
      }
      return usr1.id - usr2.id;
    })
    .map((user: Friend, index: number) => (
      <Player key={index} nickname={user.username} id={user.id} image={user.image_url} isConnected={user.connected} />
    ));

  const searchOnlineFriends = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  return (
    <Offcanvas
      className={styles.panel}
      show={show}
      onHide={handleClose}
      placement="end"
      aria-label={t('friends.title')}
    >
      <div className={styles.head}>
        <Avatar src={userdata?.image_url} width={48} height={48} alt="" />
        <div className={styles.identity}>
          <p className={`truncate ${styles.name}`} title={userdata?.username}>
            {userdata?.username}
          </p>
          <p className={styles.id}>#{userdata?.id}</p>
        </div>
        <NotificationMenu notifications={notifications_data} />
        <button type="button" className="icon-button" aria-label={t('friends.close')} onClick={handleClose}>
          <IoClose />
        </button>
      </div>
      <label className={styles.search}>
        <IoIosSearch aria-hidden />
        <input
          className="text-input"
          type="search"
          placeholder={t('friends.findOne')}
          aria-label={t('friends.findOne')}
          onChange={searchOnlineFriends}
        />
      </label>
      <div className={styles.list}>
        {filteredFriends.length > 0 ? (
          filteredFriends
        ) : (
          <p className="empty">{searchTerm ? t('friends.noMatch') : t('friends.none')}</p>
        )}
      </div>
      <button
        type="button"
        className="button"
        onClick={() => {
          handleClose();
          setfriendModal();
        }}
      >
        <ImUserPlus aria-hidden /> {t('friends.addFriend')}
      </button>
    </Offcanvas>
  );
}
