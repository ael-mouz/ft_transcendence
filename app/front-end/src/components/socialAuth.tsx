'use client';

import { FaGoogle, FaGithub } from 'react-icons/fa';
import { Si42 } from 'react-icons/si';
import { t } from '@/lib/text';

/** Hidden until their keys are set on the server. To bring one back, take it out of this list. */
const turnedOff = ['google'];

interface Props {
  className?: string;
  platform?: string;
}

export default function SocialAuth({ className, platform }: Props) {
  const handleAuthRedirect = async () => {
    try {
      window.location.href = `${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/social/${platform}/redirect`;
    } catch (error) {
      // console.error(`Error: ${error}`);
    }
  };

  if (platform && turnedOff.includes(platform)) return null;

  return (
    <button
      className={className}
      onClick={handleAuthRedirect}
      type="button"
      aria-label={t('auth.with', { platform: platform ?? '' })}
    >
      {platform === 'google' && <FaGoogle aria-hidden />}
      {platform === 'github' && <FaGithub aria-hidden />}
      {platform === '42' && <Si42 aria-hidden />}
    </button>
  );
}
