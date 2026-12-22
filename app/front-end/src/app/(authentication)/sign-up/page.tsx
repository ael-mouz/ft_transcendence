'use client';

import AuthLayout from '@/components/authLayout';
import styles from '@/components/styles/authLayout.module.css';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FormEvent } from 'react';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';
import { serverUnreachable } from '@/utils/notify';
import Link from 'next/link';
import SocialAuth from '../../../components/socialAuth';
import showErrors from '@/utils/showErrors';

export default function SignUp() {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  const signUpPost = async (event: FormEvent<HTMLFormElement>) => {
    try {
      event.preventDefault();
      setIsBusy(true);
      const form = new FormData(event.currentTarget);
      const first_name = form.get('first_name') as string;
      const last_name = form.get('last_name') as string;
      const username = form.get('user_name') as string;
      const display_name = form.get('display_name') as string;
      const email = form.get('email') as string;
      const password = form.get('password') as string;
      const csrftoken = Cookies.get('csrftoken') || '';
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/sign-up`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrftoken },
        body: JSON.stringify({
          first_name,
          last_name,
          username,
          display_name,
          email,
          password,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        const { access, refresh } = data;
        toast.success('Account created. Good luck out there.');
        Cookies.set('access', access);
        Cookies.set('refresh', refresh);
        router.push('/dashboard');
      } else {
        showErrors(data);
      }
    } catch (error: any) {
      serverUnreachable();
    } finally {
      setIsBusy(false);
    }
  };
  return (
    <AuthLayout title="Create your account" subtitle="Pick a name and start playing.">
      <form className={styles.form} onSubmit={signUpPost}>
        <div className={styles.pair}>
          <label className="field">
            <span>First name</span>
            <input className="text-input" type="text" autoComplete="given-name" name="first_name" required />
          </label>
          <label className="field">
            <span>Last name</span>
            <input className="text-input" type="text" autoComplete="family-name" name="last_name" required />
          </label>
          <label className="field">
            <span>Username</span>
            <input className="text-input" type="text" autoComplete="username" name="user_name" required />
          </label>
          <label className="field">
            <span>Display name</span>
            <input className="text-input" type="text" autoComplete="nickname" name="display_name" required />
          </label>
        </div>
        <label className="field">
          <span>Email</span>
          <input className="text-input" type="email" autoComplete="email" name="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="text-input" type="password" autoComplete="new-password" name="password" required />
        </label>
        <button className="button" type="submit" disabled={isBusy}>
          {isBusy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className={styles.divider}>or continue with</p>
      <div className={styles.social}>
        <SocialAuth className="button quiet" platform="google" />
        <SocialAuth className="button quiet" platform="github" />
        <SocialAuth className="button quiet" platform="42" />
      </div>
      <p className={styles.switch}>
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
