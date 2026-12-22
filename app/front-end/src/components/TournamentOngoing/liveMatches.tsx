import styles from '@/components/TournamentOngoing/styles.module.css';
import { UserInfoTypes, UserTypes } from '@/lib/tournament-ongoing-type/ongoingTypes';

const defaultPicture = '/assets/images/gameProfiles/default_profile.png';

function MatchPlayer({ user }: { user: UserInfoTypes }) {
  return (
    <span className={styles.player}>
      <img
        src={user.photoUrl || defaultPicture}
        alt=""
        onError={(event) => (event.currentTarget.src = defaultPicture)}
      />
      <span className="truncate" title={user.name}>
        {user.name || 'To be decided'}
      </span>
    </span>
  );
}

function LiveTournamentMatches({ user1, user2 }: UserTypes) {
  if (user1.name === '')
    return (
      <div className={`panel ${styles.live}`}>
        <p className={styles.idle}>Pick a tournament and press Watch to follow it live.</p>
      </div>
    );

  return (
    <div className={`panel gilded ${styles.live}`}>
      <MatchPlayer user={user1} />
      <p className={styles.score}>
        {user1.score} <span>–</span> {user2.score}
      </p>
      <MatchPlayer user={user2} />
    </div>
  );
}

export { LiveTournamentMatches, MatchPlayer };
