'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { TbAppsFilled } from 'react-icons/tb';
import { IoChatbubble, IoGameController, IoStatsChart } from 'react-icons/io5';
import { IoMdLogOut, IoMdSettings } from 'react-icons/io';
import { FaRankingStar, FaTrophy } from 'react-icons/fa6';
import styles from './styles/sideBar.module.css';
import { signOut } from '@/components/sign-out/signOut';

const links = [
  { href: '/dashboard', label: 'Home', Icon: TbAppsFilled },
  { href: '/game', label: 'Play', Icon: IoGameController },
  { href: '/chat', label: 'Chat', Icon: IoChatbubble },
  { href: '/leaderboard', label: 'Leaderboard', Icon: FaRankingStar },
  { href: '/achievements', label: 'Achievements', Icon: FaTrophy },
  { href: '/statistics', label: 'Statistics', Icon: IoStatsChart },
  { href: '/settings', label: 'Settings', Icon: IoMdSettings },
];

interface Props {
  /** Always show the labels, for the mobile menu. */
  expanded?: boolean;
  onNavigate?: () => void;
}

export default function SideBar({ expanded = false, onNavigate }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav className={`${styles.nav} ${expanded ? styles.expanded : ''}`} aria-label="Main">
      <Link href="/dashboard" className={styles.brand} onClick={onNavigate} aria-label="Val-Pong home">
        <img src="/assets/images/icons/LOGO.svg" width={40} height={40} alt="" />
        <span className={`wordmark ${styles.label}`}>VAL-PONG</span>
      </Link>
      <ul className={styles.links}>
        {links.map(({ href, label, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`${styles.link} ${active ? styles.active : ''}`}
                aria-current={active ? 'page' : undefined}
                title={label}
                onClick={onNavigate}
              >
                <Icon className={styles.icon} aria-hidden />
                <span className={styles.label}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <button type="button" className={styles.link} title="Sign out" onClick={() => signOut(router)}>
        <IoMdLogOut className={styles.icon} aria-hidden />
        <span className={styles.label}>Sign out</span>
      </button>
    </nav>
  );
}
