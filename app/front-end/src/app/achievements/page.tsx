'use client';

import React from 'react';
import { useEffect, useState, Dispatch, SetStateAction } from 'react';
import styles from './styles.module.css';
import Cookies from 'js-cookie';
import NavBar from '@/components/NavBar/NavBar';
import Loader from '@/components/Loader/Loader';
import { serverUnreachable } from '@/utils/notify';

interface Props {
  title?: string;
  subTitle?: string;
  imageURL?: string;
  achieved?: boolean;
}

type AchievementsType = {
  [key: string]: {
    [key: string]: boolean;
  };
};

type AchievementsProps = {
  achievements: Partial<AchievementsType>;
  choosenTab: string;
};

interface RenderBadgesProps {
  content: {
    title: string;
    subTitle: string;
    imageURL: string;
    achieved: any;
  }[];
}

type AchivProps = {
  choosenTab: string;
  achievements: Partial<AchievementsType>;
  setAchievements: Dispatch<SetStateAction<Partial<AchievementsType>>>;
};

const AchievementsProgressBar: React.FC<AchievementsProps> = React.memo(
  ({ achievements, choosenTab }: AchievementsProps) => {
    let achivementsUnlockedCount: number = 0;
    let totalUnlocked: number = 0;
    Object.values(achievements).map((value) => {
      if (value) {
        Object.values(value).map((v) => {
          if (v === true) {
            achivementsUnlockedCount += 1;
          }
          totalUnlocked++;
        });
      }
    });

    const unlockedAchievements: number =
      choosenTab === 'All'
        ? Math.ceil((achivementsUnlockedCount / (totalUnlocked || 1)) * 100)
        : choosenTab === 'Match' && achievements.match
          ? Math.ceil(
              (Object.values(achievements.match).filter((value) => value === true).length /
                Object.entries(achievements.match).length) *
                100,
            )
          : choosenTab === 'Tournament' && achievements.tournament
            ? Math.ceil(
                (Object.values(achievements.tournament).filter((value) => value === true).length /
                  Object.entries(achievements.tournament).length) *
                  100,
              )
            : 0;
    return (
      <div className={styles.progress}>
        <div
          className={styles.track}
          role="progressbar"
          aria-label="Achievements unlocked"
          aria-valuenow={unlockedAchievements || 0}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${unlockedAchievements || 0}%` }} />
        </div>
        <strong>{unlockedAchievements || 0}% unlocked</strong>
      </div>
    );
  },
);

const AchivementCard: React.FC<Props> = React.memo(({ title, subTitle, imageURL, achieved }: Props) => {
  return (
    <article className={`panel ${achieved ? 'gilded' : styles.locked} ${styles.card}`}>
      <img src={imageURL} alt="" />
      <div>
        <h2 className="panel-title">{title}</h2>
        <p>{subTitle}</p>
        <span className={styles.state}>{achieved ? 'Unlocked' : 'Locked'}</span>
      </div>
    </article>
  );
});

const RenderBadges: React.FC<RenderBadgesProps> = React.memo(({ content }: RenderBadgesProps) => {
  return (
    <div className={styles.grid}>
      {content.map(({ title, subTitle, imageURL, achieved }) => (
        <AchivementCard key={title} title={title} subTitle={subTitle} imageURL={imageURL} achieved={achieved} />
      ))}
    </div>
  );
});

const Achievements: React.FC<AchivProps> = React.memo(({ choosenTab, achievements, setAchievements }: AchivProps) => {
  const access = Cookies.get('access');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const getAchievements = async () => {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/achievements`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        const data = await response.json();
        if (response.ok) setAchievements(data);
      } catch (error) {
        serverUnreachable();
      }
      setIsLoading(false);
    };
    getAchievements();
  }, []);

  const badgeContent = [
    // TOURNAMENT achievements
    {
      title: 'Early bird',
      subTitle: 'Win a quarter-final match within the first three minutes',
      imageURL: '/assets/images/badges/early.webp',
      achieved: achievements.tournament ? achievements.tournament['early'] : false,
    },
    {
      title: 'Unstoppable force',
      subTitle: 'Win a tournament with the highest ball speed',
      imageURL: '/assets/images/badges/unstoppable.webp',
      achieved: achievements.tournament ? achievements.tournament['unstoppable'] : false,
    },
    {
      title: 'Frontrunner',
      subTitle: 'Win a final of a tournament within five minutes',
      imageURL: '/assets/images/badges/front.webp',
      achieved: achievements.tournament ? achievements.tournament['front'] : false,
    },
    {
      title: 'Speedy victory',
      subTitle: 'Win a game with a score of 7-0 within three minutes',
      imageURL: '/assets/images/badges/speedy.webp',
      achieved: achievements.match ? achievements.match['speedy'] : false,
    },
    {
      title: 'Twenty wins',
      subTitle: 'Win 20 games',
      imageURL: '/assets/images/badges/win20.webp',
      achieved: achievements.match ? achievements.match['win20'] : false,
    },
    {
      title: 'Table king / queen',
      subTitle: 'Win ten games in a row without losing',
      imageURL: '/assets/images/badges/king.webp',
      achieved: achievements.match ? achievements.match['king'] : false,
    },
  ];

  if (isLoading) return <Loader label="Loading your achievements" />;

  return (
    <>
      {choosenTab === 'All' ? (
        <RenderBadges content={badgeContent} />
      ) : choosenTab === 'Match' ? (
        <RenderBadges content={badgeContent.slice(3, 6)} />
      ) : (
        <RenderBadges content={badgeContent.slice(0, 3)} />
      )}
    </>
  );
});

function AchievementsPage() {
  const options = ['All', 'Tournament', 'Match'];
  const [choosenTab, setChoosenTab] = useState<string>('All');
  const [achievements, setAchievements] = useState<Partial<AchievementsType>>({});

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Achievements</h1>
        <NavBar options={options} setChoosenTab={setChoosenTab} />
      </div>
      <AchievementsProgressBar achievements={achievements} choosenTab={choosenTab} />
      <Achievements choosenTab={choosenTab} achievements={achievements} setAchievements={setAchievements} />
    </div>
  );
}

export default AchievementsPage;
