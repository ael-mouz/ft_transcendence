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
import { currentLocale, t } from '@/lib/text';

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
  currentTab: Tab;
  setTournamentID: React.Dispatch<React.SetStateAction<string>>;
}

/********** Utils */

const tabs = ['all', 'ongoing', 'completed', 'mine', 'local'] as const;
type Tab = (typeof tabs)[number];

/** Where the answer of the back end holds the tournaments of a tab. */
const listOf = {
  all: 'all_tournaments',
  ongoing: 'ongoing_tournaments',
  completed: 'completed_tournaments',
  mine: 'my_tournaments',
};

function formatDate(str: string): string {
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return str;
  return date.toLocaleString(currentLocale(), { dateStyle: 'medium', timeStyle: 'short' });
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
        date={currentTab === 'completed' ? formatDate(obj.tournament_end) : formatDate(obj.tournament_start)}
        participantsJoined={obj.participantsJoined}
        imageUrl={obj.image_url}
        id={obj.tournament_id.toString()}
        pageUrl={`/game/Tournament/${obj.tournament_id}`}
        buttonText={obj.tournament_end === null && currentTab === 'ongoing' ? 'WATCH' : 'JOIN'}
        setTournamentID={setTournamentID}
        isFinished={obj.tournament_end !== null}
      />
    </div>
  );
}

async function getTournamentsTabData(
  currentTab: Exclude<Tab, 'local'>,
  setTournamentID: React.Dispatch<React.SetStateAction<string>>,
  setAllTournaments: React.Dispatch<React.SetStateAction<Partial<{ [key: string]: TournamentDetails }>>>,
): Promise<React.JSX.Element[]> {
  const data: TournamentsData | null = await fetchTournamentsData();
  const tournamentCards: React.JSX.Element[] = [];
  if (data) {
    setAllTournaments(data[listOf.all]);
    Object.values(data[listOf[currentTab]]).map((obj) => {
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
      toast.error(t('tournaments.cleared'));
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
  /************ used to decide which tab to render */
  const [choosenTab, setChoosenTab] = useState<Tab>('all');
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
    if (choosenTab !== 'local') {
      const data = async () => {
        const promise = await getTournamentsTabData(choosenTab, setTournamentID, setAllTournaments);
        setTournamentsToRender(choosenTab === 'all' ? promise.concat(localTournaments) : promise);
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
    if (isLoading) return <Loader label={t('tournaments.loading')} />;
    return tournamentsToRender.length > 0 ? tournamentsToRender : empty(emptyText);
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">{t('tournaments.title')}</h1>
        <input
          className={`text-input ${styles.search}`}
          type="search"
          id="search_input"
          placeholder={t('tournaments.search')}
          aria-label={t('tournaments.search')}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => searchTournament(e.target.value)}
        />
      </div>
      <div className={styles.tabs}>
        <NavBar tabs={tabs} label={(tab) => t(`tournaments.tab.${tab}`)} onChange={setChoosenTab} />
      </div>
      <section hidden={Boolean(isSearching)}>
        {choosenTab === 'mine' ? (
          <div className={styles.split}>
            <div className={styles.cards}>{remoteCards(t('tournaments.none.mine'))}</div>
            <RemoteTournamentForm onCreated={() => setRefresh((prev) => prev + 1)} />
          </div>
        ) : choosenTab === 'local' ? (
          <div className={styles.split}>
            <div className={styles.cards}>
              {localTournaments.length > 0 ? localTournaments : empty(t('tournaments.none.local'))}
            </div>
            <LocalTournamentForm setRerender={setRerenderLocalTourn} />
          </div>
        ) : choosenTab === 'ongoing' ? (
          <div className={styles.split}>
            <TournamentOngoing pageUrl={tournamentID} />
            <div className={styles.cards}>{remoteCards(t('tournaments.none.ongoing'))}</div>
          </div>
        ) : (
          <div className={styles.cards}>{remoteCards(t('tournaments.none.all'))}</div>
        )}
      </section>
      <section hidden={!isSearching}>
        <div className={styles.cards}>
          {tournamentsToRenderSearch.length > 0 ? tournamentsToRenderSearch : empty(t('tournaments.none.search'))}
        </div>
      </section>
    </div>
  );
};

export default Tournament;
