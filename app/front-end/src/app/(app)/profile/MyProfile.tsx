'use client';

import ProfileView from '@/components/profileView';
import { MatchRow } from '@/components/table';
import Form from 'react-bootstrap/Form';
import Modal from 'react-bootstrap/Modal';
import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { errorFor } from '@/lib/errors';
import usePageData from '@/lib/pageData';
import showErrors from '@/utils/showErrors';
import ErrorScreen from '@/components/ErrorScreen/ErrorScreen';
import Loader from '@/components/Loader/Loader';
import { t } from '@/lib/text';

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

export default function MyProfile() {
  const { data: profile, status, failed, reload } = usePageData<ProfileData>('profile');

  const [modalShow, setModalShow] = useState<boolean>(false);

  const [quote, setQuote] = useState<string>('');
  const [intro, setIntro] = useState<string>('');

  const router = useRouter();

  // Not while the form is open: a late answer must not undo what is being typed
  useEffect(() => {
    if (modalShow) return;
    setQuote(profile?.quote ?? '');
    setIntro(profile?.intro ?? '');
  }, [profile, modalShow]);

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
        toast.success(t('profile.bioSaved'));
        reload();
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
      {failed && <ErrorScreen code={errorFor(status)} />}
      {!failed && !profile && <Loader size="page" label={t('profile.loading')} />}
      {profile && (
        <ProfileView
          isMe
          profile={profile}
          actions={
            <>
              <button type="button" className="button" onClick={() => router.push('/game')}>
                {t('profile.play')}
              </button>
              <button type="button" className="button quiet" onClick={() => setModalShow(true)}>
                {t('profile.editBio')}
              </button>
              <button type="button" className="button quiet" onClick={() => router.push('/settings')}>
                {t('profile.settings')}
              </button>
            </>
          }
        />
      )}
      <Modal show={modalShow} onHide={() => setModalShow(false)} centered aria-labelledby="edit-bio">
        <Modal.Header closeButton closeVariant="white">
          <Modal.Title id="edit-bio" as="h2" className="panel-title">
            {t('profile.editBio')}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <Form noValidate validated={validated} onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="field-label" htmlFor="quote">
                {t('profile.quote')}
              </label>
              <Form.Control
                className="text-input"
                required
                type="text"
                id="quote"
                onChange={(e) => setQuote(e.target.value)}
                defaultValue={profile?.quote || ''}
              />
              <Form.Control.Feedback type="invalid">{t('profile.quoteMissing')}</Form.Control.Feedback>
            </div>
            <div className="mb-4">
              <label className="field-label" htmlFor="intro">
                {t('profile.intro')}
              </label>
              <Form.Control
                className="text-input"
                required
                type="text"
                id="intro"
                onChange={(e) => setIntro(e.target.value)}
                defaultValue={profile?.intro || ''}
              />
              <Form.Control.Feedback type="invalid">{t('profile.introMissing')}</Form.Control.Feedback>
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="button quiet" onClick={() => setModalShow(false)}>
                {t('common.cancel')}
              </button>
              <button type="submit" className="button">
                {t('common.save')}
              </button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </>
  );
}
