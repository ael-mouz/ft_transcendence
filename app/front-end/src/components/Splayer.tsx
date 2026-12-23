import React from 'react';
import Link from 'next/link';
import styles from './styles/Splayer.module.css';
import { t } from '@/lib/text';
import Avatar from '@/components/Avatar/Avatar';

interface PlayerProps {
  nickname: string;
  id: number;
  image: string;
  isConnected: boolean;
}

export default function Splayer({ nickname, image, isConnected }: PlayerProps) {
  return (
    <Link href={`/profile/${nickname}`} className={styles.friend} title={nickname}>
      <span className={`${styles.avatar} ${isConnected ? styles.online : ''}`}>
        <Avatar src={image} alt="" width={44} height={44} />
      </span>
      <span className={`truncate ${styles.name}`}>{nickname}</span>
      <span className="visually-hidden">{t(isConnected ? 'access.friend.online' : 'access.friend.offline')}</span>
    </Link>
  );
}
