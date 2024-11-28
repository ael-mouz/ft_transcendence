'use client';

import { useId } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Dropdown from 'react-bootstrap/Dropdown';
import { IoLogOut, IoPerson, IoSettingsSharp } from 'react-icons/io5';
import Avatar from '@/components/Avatar/Avatar';
import LanguageSwitch from '@/components/LanguageSwitch/LanguageSwitch';
import { signOut } from '@/components/sign-out/signOut';
import SoundToggle from '@/components/SoundToggle/SoundToggle';
import { t } from '@/lib/text';
import styles from './AccountMenu.module.css';

interface Props {
  name: string;
  image: string | null;
}

/** The player's picture, and what belongs to the player and not to a page. */
export default function AccountMenu({ name, image }: Props) {
  // The menu makes up a name of its own otherwise, and another one on the server
  const menuId = useId();
  const router = useRouter();
  const item = `dropdown-item ${styles.item}`;

  return (
    <Dropdown className={styles.account} autoClose="outside">
      <Dropdown.Toggle id={menuId} as="button" type="button" bsPrefix={styles.toggle} title={t('nav.account')}>
        <span className={styles.picture}>
          <Avatar src={image} width={40} height={40} alt="" />
        </span>
        <span className="visually-hidden">{t('nav.account')}: </span>
        <span className={`truncate ${styles.name}`}>{name}</span>
      </Dropdown.Toggle>
      <Dropdown.Menu popperConfig={{ strategy: 'fixed' }}>
        <Dropdown.Item as={Link} href="/profile" className={styles.item}>
          <IoPerson aria-hidden /> {t('nav.profile')}
        </Dropdown.Item>
        <Dropdown.Item as={Link} href="/settings" className={styles.item}>
          <IoSettingsSharp aria-hidden /> {t('nav.settings')}
        </Dropdown.Item>
        <SoundToggle className={item} labelClassName={styles.label} />
        <LanguageSwitch className={item} labelClassName={styles.label} />
        <Dropdown.Item as="button" type="button" className={styles.item} onClick={() => signOut(router)}>
          <IoLogOut aria-hidden /> {t('nav.signOut')}
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
}
