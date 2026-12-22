'use client';

import TournamentLarge from '@/components/TournamentLobby/TournamentLobbyLarge/TournamentLarge';
import TournamentSmall from '@/components/TournamentLobby/TournamentLobbySmall/TournamentSmall';
import { TournamentData } from '@/lib/game/Tournament';
import React, { useEffect, useState } from 'react';

const TournamentLobby: React.FC<TournamentData> = (data: TournamentData) => {
  const [isSmall, setIsSmall] = useState(window.innerWidth < 1000);
  useEffect(() => {
    const handleResize = () => setIsSmall(window.innerWidth < 1000);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return (
    <div className="container-fluid vh-100 p-0 m-0" style={{ overflow: 'auto', width: '98%' }}>
      {isSmall ? <TournamentSmall {...data} /> : <TournamentLarge {...data} />}
    </div>
  );
};

export default TournamentLobby;
