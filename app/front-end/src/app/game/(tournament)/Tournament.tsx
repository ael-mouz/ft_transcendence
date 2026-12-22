'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './Tournament.module.css';
import NavBar from '@/components/NavBar/NavBar';

import { RemoteTournamentForm } from '@/components/TournamentForm/remoteForm';
import { LocalTournamentForm } from '@/components/TournamentForm/localForm';
import TournamentCard from '@/components/TournamentCard/TournamentCard';
import { LocalTournamentProps } from '@/lib/game/Tournament';
import TournamentOngoing from '@/components/TournamentOngoing/tournamentOngoing';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';
import { serverUnreachable } from '@/utils/notify';
import Loader from '@/components/Loader/Loader';

type TournamentDetails = {
  tournament_name: string;
  tournament_start: string;
  tournament_end: string;
  image_url: string;
  pageUrl: string;
  date: string;
  crated_by_me: boolean;
  tournament_id: number;
  game_difficulty: number;
  participantsJoined: number;
};

type TournamentsData = {
  [key: string]: {
    [key: string]: TournamentDetails;
  };
};

interface RemoteTournamentHTMLTypes {
  obj: TournamentDetails;
  currentTab: string;
  setTournamentID: React.Dispatch<React.SetStateAction<string>>;
}

/********** Utils */

function rename_keys_to_match_tab_options(data: TournamentsData) {
  data['All'] = data['all_tournaments'];
  data['Ongoing'] = data['ongoing_tournaments'];
  data['Completed'] = data['completed_tournaments'];
  data['My Tournament'] = data['my_tournaments'];
  delete data['all_tournaments'];
  delete data['ongoing_tournaments'];
  delete data['completed_tournaments'];
  delete data['my_tournaments'];

  return data;
}

function formatDate(str: string): string {
  const date = new Date(str);
  const dateOptions: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
  const timeOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: 'numeric', hour12: true };
  const newTime: string = Intl.DateTimeFormat('en-US', timeOptions).format(date);
  const newDate: string = Intl.DateTimeFormat('en-US', dateOptions).format(date);
  return `${newDate}, ${newTime}`;
}

/********** Remote Tournaments */

async function fetchTournamentsData(): Promise<TournamentsData | null> {
  const getData = async () => {
    const access: string | undefined = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const promise = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/tournaments`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${access}`,
            'content-type': 'application/json',
            'X-CSRFToken': csrftoken,
          },
        });

        if (promise.ok) {
          const data: TournamentsData = await promise.json();
          return data;
        }
      } catch (error) {
        serverUnreachable();
      }
    }
    return null;
  };

  return getData();
}

function RemoteTournamentHTML({ obj, currentTab, setTournamentID }: RemoteTournamentHTMLTypes): React.JSX.Element {
  return (
    <div key={obj.tournament_name}>
      <TournamentCard
        key={obj.tournament_name}
        name={obj.tournament_name}
        date={currentTab === 'Completed' ? formatDate(obj.tournament_end) : formatDate(obj.tournament_start)}
        participantsJoined={obj.participantsJoined}
        imageUrl={obj.image_url}
        id={obj.tournament_id.toString()}
        pageUrl={`/game/Tournament/${obj.tournament_id}`}
        buttonText={obj.tournament_end === null && currentTab === 'Ongoing' ? 'WATCH' : 'JOIN'}
        setTournamentID={setTournamentID}
        isDisabled={obj.tournament_end !== null ? true : false}
      />
    </div>
  );
}

async function getTournamentsTabData(
  currentTab: string,
  setTournamentID: React.Dispatch<React.SetStateAction<string>>,
  setAllTournaments: React.Dispatch<React.SetStateAction<Partial<{ [key: string]: TournamentDetails }>>>,
): Promise<React.JSX.Element[]> {
  let data: TournamentsData | null = await fetchTournamentsData();
  const tournamentCards: React.JSX.Element[] = [];
  if (data) {
    data = rename_keys_to_match_tab_options(data);
    setAllTournaments(data['All']);
    Object.values(data[currentTab]).map((obj) => {
      tournamentCards.push(RemoteTournamentHTML({ obj, currentTab, setTournamentID }));
    });
  }

  return tournamentCards;
}

/********** Local Tournaments */

function getLocalTournamentFromStorage() {
  const data = localStorage.getItem('tournaments');
  let tournaments: LocalTournamentProps[] = [];
  if (data) {
    try {
      tournaments = JSON.parse(data);
    } catch (error) {
      toast.error('Your saved tournaments couldn’t be read, so they were cleared.');
      localStorage.removeItem('tournaments');
    }
  }
  return tournaments;
}

function LocalTournamentHTML(
  value: LocalTournamentProps,
  index: number,
  setRerenderLocalTourn?: React.Dispatch<React.SetStateAction<number>>,
): React.JSX.Element {
  return (
    <div key={index}>
      <TournamentCard
        name={value.tournament_name as string}
        date={value.date as string}
        participantsJoined={value.Participants as number}
        imageUrl={value.tournamentImage as string}
        id={index.toString()}
        pageUrl={`/game/LocalTournament/${index}`}
        buttonText="GO"
        setRerenderLocalTourn={setRerenderLocalTourn}
      />
    </div>
  );
}

function renderLocalTournaments(
  setLocalTournaments: React.Dispatch<React.SetStateAction<React.JSX.Element[]>>,
  setRerenderLocalTourn?: React.Dispatch<React.SetStateAction<number>>,
) {
  const tournamentCards: React.JSX.Element[] = [];
  let tournaments: LocalTournamentProps[] = getLocalTournamentFromStorage();

  tournaments.forEach((value, index) => {
    tournamentCards.push(LocalTournamentHTML(value, index, setRerenderLocalTourn));
  });

  setLocalTournaments(tournamentCards);
}

/********** Search Bar */

interface findNeedleInHaystackTypes extends RemoteTournamentHTMLTypes {
  haystack: unknown[];
  needle: string;
}

function findNeedleInHaystack({
  haystack,
  needle,
  currentTab,
  setTournamentID,
}: findNeedleInHaystackTypes): React.JSX.Element[] {
  const tournamentCards: React.JSX.Element[] = [];
  let filteredArray: unknown[] = [];

  if (haystack) {
    filteredArray = haystack.filter((val) => {
      if (val && typeof val === 'object' && 'tournament_name' in val) {
        if ((val.tournament_name as string).includes(needle)) {
          return !!val.tournament_name;
        }
      }
    });
  }

  filteredArray.map((obj, index) => {
    if (obj && typeof obj === 'object') {
      if ('Participants' in obj) {
        tournamentCards.push(LocalTournamentHTML(obj as LocalTournamentProps, index));
      } else {
        tournamentCards.push(RemoteTournamentHTML({ obj, currentTab, setTournamentID } as RemoteTournamentHTMLTypes));
      }
    }
  });
  return tournamentCards;
}

const Tournament: React.FC = () => {
  /************ used for NavBar */
  const NavBarOptions: string[] = ['All', 'Ongoing', 'Completed', 'My Tournament', 'Local'];
  /************ used to decide which tab to render */
  const [choosenTab, setChoosenTab] = useState<string>('All');
  /************ holds the JSX elements that will be rendered */
  const [tournamentsToRender, setTournamentsToRender] = useState<React.JSX.Element[]>([]);
  const [tournamentsToRenderSearch, setTournamentsToRenderSearch] = useState<React.JSX.Element[]>([]);
  /************ used to rerender localTournament */
  const [localTournaments, setLocalTournaments] = useState<React.JSX.Element[]>([]);
  const [rerenderLocalTourn, setRerenderLocalTourn] = useState<number>(0);
  /************ used to reload the tournaments of the backend */
  const [refresh, setRefresh] = useState<number>(0);
  /************ used to capture id from pageURL for TournamentOngoing cards */
  const [tournamentID, setTournamentID] = useState<string>('');
  /************ used for search bar */
  const [allTournaments, setAllTournaments] = useState<Partial<{ [key: string]: TournamentDetails }>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSearching, setIsSearching] = useState<Boolean>(false);

  /************  Fetches all tournament data from the backend */
  useEffect(() => {
    if (choosenTab !== 'Local') {
      const data = async () => {
        const promise = await getTournamentsTabData(choosenTab, setTournamentID, setAllTournaments);
        setTournamentsToRender(choosenTab === 'All' ? promise.concat(localTournaments) : promise);
        setIsLoading(false);
      };
      data();
    }
  }, [
    choosenTab, // cause re-render when switching tab
    isSearching, // cause re-render when search is finished
    refresh, // cause re-render when a tournament is created
    localTournaments, // cause re-render to display local tournament in "All" tab
  ]);

  /************ Renders Local Tournaments from Session Storage inside localTournaments state */
  useEffect(() => {
    renderLocalTournaments(setLocalTournaments, setRerenderLocalTourn);
  }, [rerenderLocalTourn]);

  /************ handles Local Tournament in Session Storage */
  useEffect(() => {
    const handleStorage = () => setRerenderLocalTourn((prev: number) => prev + 1);
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  /************ Search Bar */
  const searchTournament = (needle: string) => {
    if (needle == '') {
      setIsSearching(false);
      return;
    }
    const haystack = [...Object.values(allTournaments), ...getLocalTournamentFromStorage()];
    let toRender: React.JSX.Element[] = [];
    const currentTab = choosenTab;
    toRender = findNeedleInHaystack({ haystack, needle, currentTab, setTournamentID } as findNeedleInHaystackTypes);
    setTournamentsToRenderSearch(toRender);
    setIsSearching(true);
  };

  const empty = (text: string) => <p className="empty">{text}</p>;
  const remoteCards = (emptyText: string) => {
    if (isLoading) return <Loader label="Loading tournaments" />;
    return tournamentsToRender.length > 0 ? tournamentsToRender : empty(emptyText);
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Tournaments</h1>
        <input
          className={`text-input ${styles.search}`}
          type="search"
          id="search_input"
          placeholder="Search tournaments"
          aria-label="Search tournaments"
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => searchTournament(e.target.value)}
        />
      </div>
      <div className={styles.tabs}>
        <NavBar options={NavBarOptions} setChoosenTab={setChoosenTab} />
      </div>
      <section hidden={Boolean(isSearching)}>
        {choosenTab === 'My Tournament' ? (
          <div className={styles.split}>
            <div className={styles.cards}>{remoteCards('You haven’t created a tournament yet.')}</div>
            <RemoteTournamentForm onCreated={() => setRefresh((prev) => prev + 1)} />
          </div>
        ) : choosenTab === 'Local' ? (
          <div className={styles.split}>
            <div className={styles.cards}>
              {localTournaments.length > 0 ? localTournaments : empty('No local tournaments on this device yet.')}
            </div>
            <LocalTournamentForm setRerender={setRerenderLocalTourn} />
          </div>
        ) : choosenTab === 'Ongoing' ? (
          <div className={styles.split}>
            <TournamentOngoing pageUrl={tournamentID} />
            <div className={styles.cards}>{remoteCards('No tournament is being played right now.')}</div>
          </div>
        ) : (
          <div className={styles.cards}>{remoteCards('No tournaments here yet.')}</div>
        )}
      </section>
      <section hidden={!isSearching}>
        <div className={styles.cards}>
          {tournamentsToRenderSearch.length > 0 ? tournamentsToRenderSearch : empty('No tournament matches that name.')}
        </div>
      </section>
    </div>
  );
};

export default Tournament;
