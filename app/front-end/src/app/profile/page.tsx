'use client';

import ProfileView from '@/components/profileView';
import { MatchRow } from '@/components/table';
import Form from 'react-bootstrap/Form';
import Modal from 'react-bootstrap/Modal';
import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';
import showErrors from '@/utils/showErrors';
import Loader from '@/components/Loader/Loader';

interface MonthlyStats {
  months: string[];
  win: number[];
  lose: number[];
}

interface ProfileData {
  id: number;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  intro: string | null;
  quote: string | null;
  rank: string | null;
  level: number | null;
  score: number | null;
  cover_url: string | null;
  location: string | null;
  total_games: number;
  win_games: number;
  lose_games: number;
  image_url: string | null;
  monthly_stats: MonthlyStats;
  recent_matches: MatchRow[];
  achievements: string[];
}

const initProfileData: ProfileData = {
  id: 0,
  username: '',
  email: '',
  first_name: null,
  last_name: null,
  intro: null,
  quote: null,
  rank: null,
  level: null,
  score: null,
  cover_url: null,
  location: null,
  total_games: 0,
  win_games: 0,
  lose_games: 0,
  image_url: null,
  monthly_stats: {
    months: [],
    win: [],
    lose: [],
  },
  recent_matches: [],
  achievements: [],
};

export default function () {
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const [modalShow, setModalShow] = useState<boolean>(false);

  const [quote, setQuote] = useState<string>('');
  const [intro, setIntro] = useState<string>('');

  const router = useRouter();

  const fetchProfileData = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/profile`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) throw new Error('Failed to fetch data');

        const data = await res.json();
        setQuote(data.quote);
        setIntro(data.intro);
        setProfile(data);
      } catch (error) {
        setQuote('');
        setIntro('');
        setProfile(initProfileData);
        // console.error(`Error : ${error}`);
      }
    } else sessionExpired();
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  const [validated, setValidated] = useState<boolean>(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const form = event.currentTarget;
    if (form.checkValidity() === false) {
      setValidated(true);
      return;
    }

    try {
      const access = Cookies.get('access');
      const email: string = profile?.email || '';
      const username: string = profile?.username || '';
      const csrftoken = Cookies.get('csrftoken') || '';
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/game-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${access}`,
          'X-CSRFToken': csrftoken,
        },
        body: JSON.stringify({ username, email, quote, intro }),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success('Bio saved.');
        fetchProfileData();
        setModalShow(false);
      } else {
        showErrors(data);
      }
    } catch (error) {
      // console.error(`Error : ${error}`);
    }
  };

  return (
    <>
      {!profile && <Loader size="page" label="Loading your profile" />}
      {profile && (
        <ProfileView
          profile={profile}
          actions={
            <>
              <button type="button" className="button" onClick={() => router.push('/game')}>
                Play
              </button>
              <button type="button" className="button quiet" onClick={() => setModalShow(true)}>
                Edit bio
              </button>
              <button type="button" className="button quiet" onClick={() => router.push('/settings')}>
                Settings
              </button>
            </>
          }
        />
      )}
      <Modal show={modalShow} onHide={() => setModalShow(false)} centered aria-labelledby="edit-bio">
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title id="edit-bio" as="h2" className="panel-title">
            Edit bio
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <Form noValidate validated={validated} onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="field-label" htmlFor="quote">
                Quote
              </label>
              <Form.Control
                className="text-input"
                required
                type="text"
                id="quote"
                onChange={(e) => setQuote(e.target.value)}
                defaultValue={profile?.quote || ''}
              />
              <Form.Control.Feedback type="invalid">Add a quote.</Form.Control.Feedback>
            </div>
            <div className="mb-4">
              <label className="field-label" htmlFor="intro">
                About you
              </label>
              <Form.Control
                className="text-input"
                required
                type="text"
                id="intro"
                onChange={(e) => setIntro(e.target.value)}
                defaultValue={profile?.intro || ''}
              />
              <Form.Control.Feedback type="invalid">Write a few words about yourself.</Form.Control.Feedback>
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="button quiet" onClick={() => setModalShow(false)}>
                Cancel
              </button>
              <button type="submit" className="button">
                Save
              </button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </>
  );
}
