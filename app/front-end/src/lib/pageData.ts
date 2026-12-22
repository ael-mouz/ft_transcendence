'use client';

import { useCallback, useEffect, useState } from 'react';
import api, { ApiResult } from '@/lib/api';
import { readAccess } from '@/lib/session';
import { serverUnreachable, sessionExpired } from '@/utils/notify';

interface PageState<T> {
  path: string;
  data: T | null;
  status: number;
}

/** An answer this recent is not asked for again. It covers the time between pointing at a link and opening it. */
const fresh = 5_000;

const answers = new Map<string, { data: unknown; at: number }>();
const pending = new Map<string, Promise<ApiResult<any>>>();

// Two players can use the same browser one after the other
const keyOf = (path: string) => `${readAccess()?.user_id} ${path}`;

const known = <T>(path: string): T | null => (answers.get(keyOf(path))?.data as T | undefined) ?? null;

function load<T>(path: string): Promise<ApiResult<T>> {
  const key = keyOf(path);
  const answer = answers.get(key);
  if (answer && Date.now() - answer.at < fresh)
    return Promise.resolve({ ok: true, status: 200, data: answer.data as T });

  let request = pending.get(key);
  if (!request) {
    request = api<T>(path).then((result) => {
      if (pending.get(key) === request) {
        pending.delete(key);
        if (result.ok) answers.set(key, { data: result.data, at: Date.now() });
      }
      return result;
    });
    pending.set(key, request);
  }
  return request;
}

/** Starts loading what a page needs before it opens. */
export const preload = (path: string) => void load(path);

/** Forgets everything, when the player leaves. */
export function clearPageData() {
  answers.clear();
  pending.clear();
}

/**
 * What a page shows, from the back end. A page that was opened before shows what it had at once, and changes when
 * the new answer comes in.
 */
export default function usePageData<T>(path: string) {
  const [state, setState] = useState<PageState<T>>(() => ({ path, data: known<T>(path), status: 200 }));

  const receive = useCallback(
    ({ ok, status, data }: ApiResult<T>) => {
      if (status === 401) sessionExpired();
      if (status === 0 || status >= 500) serverUnreachable();
      setState((last) => ({ path, status, data: ok ? data : last.path === path ? last.data : null }));
    },
    [path],
  );

  useEffect(() => {
    let current = true;
    setState((last) => (last.path === path ? last : { path, data: known<T>(path), status: 200 }));
    load<T>(path).then((result) => current && receive(result));
    return () => {
      current = false;
    };
  }, [path, receive]);

  /** Asks again, after something changed. */
  const reload = useCallback(() => {
    const key = keyOf(path);
    answers.delete(key);
    pending.delete(key);
    return load<T>(path).then(receive);
  }, [path, receive]);

  const data = state.path === path ? state.data : known<T>(path);
  return { data, status: state.status, failed: !data && state.status !== 200, reload };
}
