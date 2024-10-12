import { useSyncExternalStore } from 'react';
import { preferencesKey as key } from './motionScript';

/** Choices that belong to this device rather than to the account. */
export interface Preferences {
  sound: boolean;
  /** From 0 to 100. */
  volume: number;
  motion: 'device' | 'reduced' | 'full';
}

const defaults: Preferences = { sound: true, volume: 60, motion: 'device' };
const listeners = new Set<() => void>();
let current: Preferences | undefined;

function read(): Preferences {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? '{}') };
  } catch {
    return defaults;
  }
}

export function getPreferences(): Preferences {
  if (typeof window === 'undefined') return defaults;
  return (current ??= read());
}

export function setPreferences(change: Partial<Preferences>) {
  current = { ...getPreferences(), ...change };
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    // Private windows can refuse to store. The choice then lasts until the page closes.
  }
  apply();
}

/** Back to how the game is on a new device. */
export function resetPreferences() {
  current = defaults;
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing was stored either
  }
  apply();
}

function apply() {
  document.documentElement.dataset.motion = motionIsReduced() ? 'reduced' : 'full';
  listeners.forEach((listener) => listener());
}

/** For effects made in JavaScript. Style sheets use [data-motion='reduced'] instead. */
export function motionIsReduced() {
  const { motion } = getPreferences();
  if (motion !== 'device') return motion === 'reduced';
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('storage', onStorage);
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', apply);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('storage', onStorage);
      window.matchMedia('(prefers-reduced-motion: reduce)').removeEventListener('change', apply);
    }
  };
}

// Another tab changed them
function onStorage(event: StorageEvent) {
  if (event.key !== key && event.key !== null) return;
  current = read();
  apply();
}

export const usePreferences = () => useSyncExternalStore(subscribe, getPreferences, () => defaults);
