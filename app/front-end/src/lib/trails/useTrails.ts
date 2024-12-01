import { useCallback, useEffect, useRef, useState } from 'react';
import Cookies from 'js-cookie';
import { toast } from 'react-toastify';
import { playSound } from '@/lib/sound';
import type { MatchEnd, Queue, RoomState, RoundMessage, RoundResult, Setup, StepMessage } from './types';
import { fromServer } from '@/lib/serverWords';
import { t } from '@/lib/text';

export type Phase = 'connecting' | 'queue' | 'room' | 'intro' | 'countdown' | 'riding' | 'roundOver' | 'over' | 'lost';

/** What the picture needs to hear at once, without waiting for React. */
export type FieldMessage = ({ action: 'round' } & RoundMessage) | ({ action: 'step' } & StepMessage);

const RETRY_MS = 1500;
const MAX_RETRIES = 10;

/* The connection to a match of light trails, from the search for riders to the result. */
export default function useTrails(query: string) {
  const [phase, setPhase] = useState<Phase>('connecting');
  const [problem, setProblem] = useState<string | null>(null);
  const [queue, setQueue] = useState<Queue | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [round, setRound] = useState<RoundMessage | null>(null);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [end, setEnd] = useState<MatchEnd | null>(null);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const socket = useRef<WebSocket | null>(null);
  const listener = useRef<((message: FieldMessage) => void) | null>(null);
  const lastRound = useRef<RoundMessage | null>(null);

  useEffect(() => {
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isOver = false;
    let isRiding = false;
    let you: number[] = [];

    const receive = (message: any) => {
      switch (message.action) {
        case 'queue':
          setQueue(message);
          setPhase('queue');
          break;
        case 'room':
          setRoom(message);
          setPhase('room');
          break;
        case 'invited':
          toast.success(t('friends.done.invited', { name: message.username }));
          break;
        case 'notice':
          toast.error(fromServer(message.text));
          break;
        case 'error':
          isOver = true;
          setProblem(fromServer(message.error));
          setPhase('lost');
          break;
        case 'setup':
          you = message.you;
          setSetup(message);
          setScores(message.scores);
          setEnd(null);
          setPhase('intro');
          if (message.mode === 'online' || message.mode === 'private') playSound('found');
          break;
        case 'round':
          lastRound.current = message;
          setRound(message);
          setScores(message.scores);
          setRoundResult(null);
          isRiding = message.seconds === 0;
          setPhase(isRiding ? 'riding' : 'countdown');
          listener.current?.(message);
          break;
        case 'step':
          if (!isRiding) {
            isRiding = true;
            setPhase('riding');
          }
          listener.current?.(message);
          break;
        case 'round_end':
          setRoundResult(message);
          setScores(message.scores);
          setPhase('roundOver');
          if (!message.is_last && message.winner !== null)
            playSound(you.includes(message.winner) ? 'score' : 'conceded');
          break;
        case 'pause':
        case 'resume':
          setIsPaused(message.action === 'pause');
          break;
        case 'end':
          isOver = true;
          setEnd(message);
          setScores(message.scores);
          setPhase('over');
          playSound(you.includes(message.winner) ? 'victory' : 'defeat');
          break;
      }
    };

    const connect = () => {
      const token = Cookies.get('access');
      const ws = new WebSocket(`${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/trails/?token=${token}&${query}`);
      socket.current = ws;
      ws.onmessage = ({ data }) => {
        retries = 0;
        receive(JSON.parse(data).message);
      };
      ws.onclose = () => {
        if (isOver) return;
        // The match goes on for 20 seconds without this player, and takes them back
        if (retries++ < MAX_RETRIES) timer = setTimeout(connect, RETRY_MS);
        else setPhase('lost');
      };
    };

    setPhase('connecting');
    setProblem(null);
    setQueue(null);
    setRoom(null);
    setSetup(null);
    setRound(null);
    setRoundResult(null);
    setEnd(null);
    setIsPaused(false);
    lastRound.current = null;
    connect();
    return () => {
      isOver = true;
      clearTimeout(timer);
      socket.current?.close();
    };
  }, [query, attempt]);

  const send = useCallback((message: Record<string, unknown>) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message));
  }, []);

  /** Hands the rounds and steps to the picture, starting with the round that is on. */
  const watch = useCallback((onMessage: (message: FieldMessage) => void) => {
    listener.current = onMessage;
    if (lastRound.current) onMessage({ action: 'round', ...lastRound.current });
    return () => {
      listener.current = null;
    };
  }, []);

  const restart = useCallback(() => setAttempt((old) => old + 1), []);

  return { phase, problem, queue, room, setup, round, roundResult, end, scores, isPaused, send, watch, restart };
}
