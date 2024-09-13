'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { serverUnreachable } from '@/utils/notify';
import Loader from '@/components/Loader/Loader';

const AuthChecker = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const refreshAccessToken = async (refreshToken: string) => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh: refreshToken }),
        });
        if (response.ok) {
          const data = await response.json();
          Cookies.set('access', data.access);
          return data.access;
        } else {
          return null;
        }
      } catch (error) {
        // console.error(`Error refreshing token: ${error}`);
        return null;
      }
    };
    const authentication = async () => {
      try {
        const access = Cookies.get('access');
        const csrftoken = Cookies.get('csrftoken') || '';
        if (access) {
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRFToken': csrftoken,
            },
            body: JSON.stringify({ token: access }),
          });
          if (response.ok) {
            setIsAuthenticated(true);
          } else {
            const refresh = Cookies.get('refresh');
            const newAccess = refresh && (await refreshAccessToken(refresh));
            if (newAccess) {
              Cookies.set('access', newAccess, { path: '/' });
              setIsAuthenticated(true);
            } else {
              setIsAuthenticated(false);
              router.push('/sign-in');
            }
          }
        } else {
          setIsAuthenticated(false);
          router.push('/sign-in');
        }
      } catch (error: any) {
        serverUnreachable();
        setIsAuthenticated(false);
        router.push('/sign-in');
      }
    };
    authentication();
  }, [router]);

  if (isAuthenticated === null) {
    return <Loader size="fullscreen" slowLabel="Waking the server up. The first visit can take a minute." />;
  }

  return isAuthenticated ? <>{children}</> : null;
};

export default AuthChecker;
