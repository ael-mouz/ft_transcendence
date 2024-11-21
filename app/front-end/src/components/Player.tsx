'use client';
import { RxDotsVertical } from 'react-icons/rx';
import Dropdown from 'react-bootstrap/Dropdown';
import styles from './styles/Player.module.css';
import { toast } from 'react-toastify';
import api from '@/lib/api';
import challenge from '@/lib/game/challenge';

import { useRouter } from 'next/navigation';
import Avatar from '@/components/Avatar/Avatar';
import { t } from '@/lib/text';

interface PlayerProps {
  nickname: string;
  id: number;
  image: string;
  isConnected: boolean;
}

function Player({ nickname, id, image, isConnected }: PlayerProps) {
  const router = useRouter();

  const block = async () => {
    const { ok } = await api('friends-block', 'POST', { username: nickname });
    if (ok) toast.success(t('friends.done.isBlockedNote', { name: nickname }));
    else toast.error(t('friends.done.blockFailed', { name: nickname }));
  };

  return (
    <div className={styles.player}>
      <span className={`${styles.avatar} ${isConnected ? styles.online : ''}`}>
        <Avatar src={image} alt="" width={44} height={44} />
      </span>
      <div className={styles.text}>
        <p className={`truncate ${styles.name}`} title={nickname}>
          {nickname}
        </p>
        <p className={styles.status}>{isConnected ? t('common.online') : t('common.offline')}</p>
      </div>
      <Dropdown align="end">
        <Dropdown.Toggle
          bsPrefix="icon-button"
          as="button"
          type="button"
          aria-label={t('friends.options', { name: nickname })}
        >
          <RxDotsVertical />
        </Dropdown.Toggle>
        <Dropdown.Menu>
          <Dropdown.Item onClick={() => router.push(`/chat?username=${nickname}`)}>
            {t('friends.message')}
          </Dropdown.Item>
          <Dropdown.Item disabled={!isConnected} onClick={() => challenge(id, router.push)}>
            {isConnected ? t('friends.challenge') : t('friends.challengeOffline')}
          </Dropdown.Item>
          <Dropdown.Item onClick={() => router.push(`/profile/${nickname}`)}>{t('friends.viewProfile')}</Dropdown.Item>
          <Dropdown.Item onClick={block}>{t('friends.block')}</Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
}

export default Player;
