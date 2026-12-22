'use client';
import { RxDotsVertical } from 'react-icons/rx';
import Dropdown from 'react-bootstrap/Dropdown';
import styles from './styles/Player.module.css';
import { toast } from 'react-toastify';
import api from '@/lib/api';
import challenge from '@/lib/game/challenge';

import { useRouter } from 'next/navigation';
import Avatar from '@/components/Avatar/Avatar';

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
    if (ok) toast.success(`${nickname} is blocked. You can undo this on their profile.`);
    else toast.error(`${nickname} could not be blocked. Try again.`);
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
        <p className={styles.status}>{isConnected ? 'Online' : 'Offline'}</p>
      </div>
      <Dropdown align="end">
        <Dropdown.Toggle bsPrefix="icon-button" as="button" type="button" aria-label={`Options for ${nickname}`}>
          <RxDotsVertical />
        </Dropdown.Toggle>
        <Dropdown.Menu>
          <Dropdown.Item onClick={() => router.push(`/chat?username=${nickname}`)}>Message</Dropdown.Item>
          <Dropdown.Item disabled={!isConnected} onClick={() => challenge(id, router.push)}>
            {isConnected ? 'Challenge' : 'Challenge (offline)'}
          </Dropdown.Item>
          <Dropdown.Item onClick={() => router.push(`/profile/${nickname}`)}>View profile</Dropdown.Item>
          <Dropdown.Item onClick={block}>Block</Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
}

export default Player;
