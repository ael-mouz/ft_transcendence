'use client';

import React, { useState, ChangeEvent, FormEvent } from 'react';
import styles from './form.module.css';
import { toast } from 'react-toastify';
import getFormattedDateTime from '@/utils/getFormattedDateTime';
import StyleField from './StyleField';
import { LocalTournamentProps } from '@/lib/game/Tournament';

interface getInputProps {
  type: string;
  id: string;
  label: string;
  updatePlayersList: (key: string, val: string) => void;
  inputLength?: number;
}

function InputRange({ id, updatePlayersList }: { id: string; updatePlayersList: (key: string, val: string) => void }) {
  return (
    <div className="field">
      <label htmlFor="myRange">Ball speed</label>
      <input
        type="range"
        min="0"
        max="2"
        step="1"
        className="range"
        onChange={(e: ChangeEvent<HTMLInputElement>) => updatePlayersList(id, e.target.value)}
        id="myRange"
      />
      <div className="range-labels">
        <span>Slow</span>
        <span>Medium</span>
        <span>Fast</span>
      </div>
    </div>
  );
}

function GetInput({ type, id, label, updatePlayersList, inputLength = 20 }: getInputProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        type={type}
        id={id}
        className="text-input"
        maxLength={inputLength}
        onChange={(e: ChangeEvent<HTMLInputElement>) => updatePlayersList(id, e.target.value)}
        onKeyDown={(e) => {
          !/^([\w ]|\w{2,})$/.test(e.key) && e.preventDefault();
        }}
        required
      />
    </div>
  );
}

function LocalTournamentForm({ setRerender }: { setRerender: React.Dispatch<React.SetStateAction<number>> }) {
  const [players, setPlayers] = useState<LocalTournamentProps>({
    tournament_name: '',
    tournamentImage: '/assets/images/art/local.jpg',
    player_1: '',
    player_2: '',
    player_3: '',
    player_4: '',
    player_5: '',
    player_6: '',
    player_7: '',
    player_8: '',
    difficulty: '1',
    style: 'arcade',
    date: '',
    Participants: 8,
    data: {
      quatre_final: {
        match1: {
          user1: { name: '', photoUrl: '/assets/images/players/player-1.jpg', score: 0, status: true },
          user2: { name: '', photoUrl: '/assets/images/players/player-2.jpg', score: 0, status: true },
        },
        match2: {
          user1: { name: '', photoUrl: '/assets/images/players/player-3.jpg', score: 0, status: true },
          user2: { name: '', photoUrl: '/assets/images/players/player-4.jpg', score: 0, status: true },
        },
        match3: {
          user1: { name: '', photoUrl: '/assets/images/players/player-5.jpg', score: 0, status: true },
          user2: { name: '', photoUrl: '/assets/images/players/player-6.jpg', score: 0, status: true },
        },
        match4: {
          user1: { name: '', photoUrl: '/assets/images/players/player-7.jpg', score: 0, status: true },
          user2: { name: '', photoUrl: '/assets/images/players/player-8.jpg', score: 0, status: true },
        },
      },
      semi_final: {
        match1: {
          user1: { name: '', photoUrl: '', score: 0, status: true },
          user2: { name: '', photoUrl: '', score: 0, status: true },
        },
        match2: {
          user1: { name: '', photoUrl: '', score: 0, status: true },
          user2: { name: '', photoUrl: '', score: 0, status: true },
        },
      },
      final: {
        match1: {
          user1: { name: '', photoUrl: '', score: 0, status: true },
          user2: { name: '', photoUrl: '', score: 0, status: true },
        },
      },
    },
  });

  const isPlayerNameDuplicate: () => boolean = () => {
    const playersName = Object.entries(players).filter(([key]) => /^player_\d+$/.test(key));

    for (const i in playersName) {
      if (playersName[i]) {
        const [key0, value0] = playersName[i];
        for (const k in playersName) {
          if (playersName[k]) {
            const [key1, value1] = playersName[k];
            if (value1 && value0 && key0 !== key1 && value0 === value1) {
              toast.error(
                `${key0.replace('player_', 'Player ')} and ${key1.replace('player_', 'player ')} have the same name.`,
              );
              return false;
            }
          }
        }
        if (value0.length < 3) {
          toast.error(`${key0.replace('player_', 'Player ')} needs a name of at least 3 characters.`);
          return false;
        }
      }
    }
    return true;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isPlayerNameDuplicate()) {
      return;
    }
    const data = localStorage.getItem('tournaments');
    let tournaments: LocalTournamentProps[] = [];

    if (data) {
      try {
        tournaments = JSON.parse(data);
      } catch (error) {
        toast.error('Your saved tournaments couldn’t be read.');
        return;
      }
    }
    if (tournaments.length >= 5) {
      toast.error('You can keep 5 local tournaments. Delete one to make room.');
      return;
    }
    for (const key in tournaments) {
      if (tournaments[key].tournament_name === players['tournament_name']) {
        toast.error('You already have a tournament with that name.');
        return;
      }
    }
    players['date'] = getFormattedDateTime();
    tournaments.push(players);
    localStorage.setItem('tournaments', JSON.stringify(tournaments));
    toast.success(`${players['tournament_name']} is ready to play.`);
    setRerender((prev: number) => (prev += 1));
  };

  const updatePlayersList: (key: string, val: string) => void = (key: string, val: string) => {
    if ((key.match(/player_\d+/) || key.match(/tournament_name|difficulty|style/)) && typeof val === 'string') {
      setPlayers((prevPlayers) => ({
        ...prevPlayers,
        [key]: val,
      }));
    }
  };
  const inputData = [
    {
      type: 'text',
      id: 'tournament_name',
      label: 'Tournament name',
    },
    ...Array.from({ length: 8 }, (_, i) => ({
      type: 'text',
      id: `player_${i + 1}`,
      label: `Player ${i + 1}`,
    })),
  ];

  return (
    <form className={`panel ${styles.form}`} onSubmit={handleSubmit}>
      <h2 className="panel-title">New local tournament</h2>
      <GetInput {...inputData[0]} inputLength={30} updatePlayersList={updatePlayersList} />
      <InputRange id="difficulty" updatePlayersList={updatePlayersList} />
      <StyleField onChange={(style) => updatePlayersList('style', style)} />
      <div className={styles.players}>
        {inputData.slice(1).map((elem) => (
          <GetInput key={elem.id} {...elem} inputLength={20} updatePlayersList={updatePlayersList} />
        ))}
      </div>
      <button className="button" type="submit">
        Create tournament
      </button>
    </form>
  );
}

export { LocalTournamentForm };
