import React from 'react';
import styles from './styles/user_chat.module.css';
import Avatar from '@/components/Avatar/Avatar';
import { t } from '@/lib/text';

interface Users {
  id: number;
  username: string;
  image_url: string;
  message_waiting: boolean;
}

interface Props {
  handleAbout: () => void;
  handleShow: () => void;
  handleChat: (username: string) => void;
  setChatUsers: React.Dispatch<React.SetStateAction<Users[]>>;
  username: string;
  last_message: string;
  time: string;
  image_url: string;
  waiting_msg: boolean;
  selected: boolean;
  fullscreen: boolean;
}

export default function UserChat({
  handleChat,
  username,
  last_message,
  time,
  image_url,
  handleAbout,
  handleShow,
  waiting_msg,
  setChatUsers,
  selected,
  fullscreen,
}: Props) {
  const updateState = () => {
    handleChat(username);

    setChatUsers((prevUsers) =>
      prevUsers.map((user) => (user.username === username ? { ...user, message_waiting: false } : user)),
    );
  };

  // Below the width of the third column, the picture opens the player's details
  const openAbout = () => {
    if (window.innerWidth < 1400) handleAbout();
  };

  return (
    <div className={`${styles.row} ${selected ? styles.selected : ''}`} onClick={updateState}>
      <button
        type="button"
        className={styles.picture}
        aria-label={t('chat.aboutName', { name: username })}
        onClick={openAbout}
      >
        <Avatar src={image_url} height={46} width={46} alt="" />
      </button>
      <button
        type="button"
        className={styles.text}
        aria-current={selected || undefined}
        onClick={fullscreen ? handleShow : undefined}
      >
        <span className={styles.top}>
          <span className={`truncate ${styles.name}`}>{username}</span>
          <span className={styles.time}>{waiting_msg ? <b className={styles.fresh}>{t('chat.new')}</b> : time}</span>
        </span>
        <span className={`truncate ${styles.last}`}>
          <bdi>{last_message}</bdi>
        </span>
      </button>
    </div>
  );
}
