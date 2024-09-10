import { useEffect, useState } from 'react';
import NavBar from '../NavBar/NavBar';
import { LiveTournamentMatches, MatchPlayer } from '@/components/TournamentOngoing/liveMatches';
import styles from '@/components/TournamentOngoing/styles.module.css';
import Cookies from 'js-cookie';
import {
  LiveMatchesTypes,
  UserInfoTypes,
  RenderUpcomingMatchesTypes,
  QuarterFinalMatchTypes,
  SemiFinalMatchTypes,
  FinalMatchTypes,
} from '@/lib/tournament-ongoing-type/ongoingTypes';
import React from 'react';

interface connectSocketTypes {
  pageUrl: string;
  setData: React.Dispatch<React.SetStateAction<LiveMatchesTypes>>;
}

const initData = {
  action: 'update_live',
  data: {
    quarter_final: {
      match1: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
      match2: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
      match3: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
      match4: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
    },
    semi_final: {
      match1: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
      match2: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
    },
    final: {
      match1: {
        user1: { name: '', photoUrl: '', score: 0, status: false },
        user2: { name: '', photoUrl: '', score: 0, status: false },
      },
    },
  },
};

/* Follows a tournament and returns the function that stops following it */
function connectToSocket({ pageUrl, setData }: connectSocketTypes) {
  const access: string | undefined = Cookies.get('access');
  setData(initData);
  if (!pageUrl || !access) return;

  const socket = new WebSocket(
    `${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/pingpong/tournament/${pageUrl}/?token=${access}&watch=true`,
  );
  socket.onmessage = (event) => {
    const { message } = JSON.parse(event.data);
    if (message.action === 'TournamentData') {
      setData({
        ...initData,
        data: {
          quarter_final: message.tournamentdata.quarter_final as QuarterFinalMatchTypes,
          semi_final: message.tournamentdata.semi_final as SemiFinalMatchTypes,
          final: message.tournamentdata.final as FinalMatchTypes,
        },
      });
    }
  };

  return () => {
    socket.onmessage = null;
    socket.close();
  };
}

function RenderUpcomingMatches({ round, setmatchToRenderLive }: RenderUpcomingMatchesTypes): JSX.Element {
  return (
    <div className={styles.matches}>
      {Object.keys(round).map((key) => (
        <button key={key} type="button" className={styles.match} onClick={() => setmatchToRenderLive(key)}>
          <MatchPlayer user={round[key].user1} />
          <span className={styles.versus}>vs</span>
          <MatchPlayer user={round[key].user2} />
        </button>
      ))}
    </div>
  );
}

function TournamentOngoing({ pageUrl }: { pageUrl: string }): JSX.Element {
  const options = ['Quarter Final', 'Semi Final', 'Final'];
  const [currentOptionTab, setcurrentOptionTab] = useState<string>('Quarter Final');
  const [matchToRenderLive, setmatchToRenderLive] = useState<string>('match1');
  const [data, setData] = useState<LiveMatchesTypes>(initData);
  // Disconnect from old socket endpoint and connect to a new one
  useEffect(() => connectToSocket({ pageUrl, setData }), [pageUrl]);

  const round = data.data[currentOptionTab.replace(' ', '_').toLowerCase()];
  const live = round[matchToRenderLive] ?? round['match1'];

  return (
    <section className={styles.ongoing}>
      <LiveTournamentMatches user1={live.user1} user2={live.user2} />
      <NavBar options={options} setChoosenTab={setcurrentOptionTab} />
      <RenderUpcomingMatches round={round} setmatchToRenderLive={setmatchToRenderLive} />
    </section>
  );
}

export default TournamentOngoing;
