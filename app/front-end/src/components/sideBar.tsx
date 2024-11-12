'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { TbAppsFilled } from 'react-icons/tb';
import { IoChatbubble, IoGameController, IoStatsChart } from 'react-icons/io5';
import { IoMdLogOut, IoMdSettings } from 'react-icons/io';
import type { IconType } from 'react-icons';
import { FaRankingStar, FaTrophy } from 'react-icons/fa6';
import styles from './styles/sideBar.module.css';
import { signOut } from '@/components/sign-out/signOut';
import SoundToggle from '@/components/SoundToggle/SoundToggle';
import Wordmark from '@/components/Wordmark/Wordmark';
import { gameName } from '@/lib/brand';
import { preload } from '@/lib/pageData';
import { statisticsPath } from '@/lib/stats';
import { useTimeZone } from '@/lib/timeZone';
import { t } from '@/lib/text';

interface Destination {
  href: string;
  label: string;
  Icon: IconType;
  /** What the page asks the back end for. It starts loading when the player points at the link. */
  data?: string | ((timeZone: string) => string);
}

const links: Destination[] = [
  { href: '/dashboard', label: 'Home', Icon: TbAppsFilled, data: 'dashboard' },
  { href: '/game', label: 'Play', Icon: IoGameController },
  { href: '/chat', label: 'Chat', Icon: IoChatbubble },
  { href: '/leaderboard', label: 'Leaderboard', Icon: FaRankingStar, data: 'leaderboard' },
  { href: '/profile', label: t('career.nav'), Icon: FaTrophy, data: 'career/me' },
  { href: '/statistics', label: 'Statistics', Icon: IoStatsChart, data: (timeZone) => statisticsPath(timeZone) },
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
  const timeZone = useTimeZone();

  return (
    <nav className={`${styles.nav} ${expanded ? styles.expanded : ''}`} aria-label="Main">
      <Link href="/dashboard" className={styles.brand} prefetch onClick={onNavigate} aria-label={`${gameName} home`}>
        <img src="/assets/images/icons/LOGO.svg" width={40} height={40} alt="" />
        <Wordmark className={styles.label} />
      </Link>
      <ul className={styles.links}>
        {links.map(({ href, label, Icon, data }) => {
          // The profile of somebody else is not your career
          const active = href === '/profile' ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`${styles.link} ${active ? styles.active : ''}`}
                aria-current={active ? 'page' : undefined}
                title={label}
                // The whole page, not only its loading screen, so that it opens at once
                prefetch
                onClick={onNavigate}
                onPointerEnter={() => data && !active && preload(typeof data === 'string' ? data : data(timeZone))}
              >
                <Icon className={styles.icon} aria-hidden />
                <span className={styles.label}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <SoundToggle className={styles.link} iconClassName={styles.icon} labelClassName={styles.label} />
      <button type="button" className={styles.link} title="Sign out" onClick={() => signOut(router)}>
        <IoMdLogOut className={styles.icon} aria-hidden />
        <span className={styles.label}>Sign out</span>
      </button>
    </nav>
  );
}
