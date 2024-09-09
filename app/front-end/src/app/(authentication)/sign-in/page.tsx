'use client';
import AuthLayout from '@/components/authLayout';
import styles from '@/components/styles/authLayout.module.css';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FormEvent } from 'react';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Link from 'next/link';
import SocialAuth from '../../../components/socialAuth';
import TwoFa from '../../../components/twoFa';
import showErrors from '@/utils/showErrors';

export default function SignInPage() {
  const router = useRouter();
  const [twoFaToken, setTwoFaToken] = useState<string>('');

  /* A social sign-in comes back here when the account also needs a 2FA code */
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('two_fa_token');
    if (token) setTwoFaToken(token);
  }, []);

  const signInPost = async (event: FormEvent<HTMLFormElement>) => {
    try {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const email = form.get('email') as string;
      const password = form.get('password') as string;
      const csrftoken = Cookies.get('csrftoken') || '';
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/sign-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrftoken,
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (response.ok) {
        const { access, refresh, is_2fa_enabled, two_fa_token } = data;
        if (is_2fa_enabled == 'True') {
          setTwoFaToken(two_fa_token);
        } else {
          toast.success('Successfully signed in !');
          Cookies.set('access', access, { path: '/' });
          Cookies.set('refresh', refresh, { path: '/' });
          router.push('/dashboard');
        }
      } else {
        showErrors(data);
      }
    } catch (error) {
      toast.error('Cannot reach the server, please try again');
    }
  };
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to get back to the table.">
      {twoFaToken && <TwoFa token={twoFaToken} qr={false} />}
      <form className={styles.form} onSubmit={signInPost}>
        <label className="field">
          <span>Email</span>
          <input className="text-input" type="email" autoComplete="email" name="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="text-input" type="password" autoComplete="current-password" name="password" required />
        </label>
        <button className="button" type="submit">
          Sign in
        </button>
      </form>
      <p className={styles.divider}>or continue with</p>
      <div className={styles.social}>
        <SocialAuth className="button quiet" platform="google" />
        <SocialAuth className="button quiet" platform="github" />
        <SocialAuth className="button quiet" platform="42" />
      </div>
      <p className={styles.switch}>
        New here? <Link href="/sign-up">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
