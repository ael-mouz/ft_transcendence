'use client';
import styles from './styles/chat_messages.module.css';
import Cookies from 'js-cookie';

import { FaTableTennisPaddleBall } from 'react-icons/fa6';
import { IoIosSend } from 'react-icons/io';
import { Fragment, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';

import { useRouter } from 'next/navigation';
import Avatar from '@/components/Avatar/Avatar';
import Loader from '@/components/Loader/Loader';
import challenge from '@/lib/game/challenge';
import { currentLocale, t } from '@/lib/text';

interface Users {
  id: number;
  username: string;
  image_url: string;
  message_waiting: boolean;
}

interface Props {
  selectedChat: string;
  setChatUsers: React.Dispatch<React.SetStateAction<Users[]>>;
  messages: Message[] | undefined;
  chatSocketRef: React.RefObject<WebSocket | null>;
}

interface Friend {
  id: number;
  username: string;
  image_url: string;
  is_online: boolean;
  freindship_id: number;
}

interface User {
  id: number;
  username: string;
  image_url: string;
  is_online: boolean;
}

interface Friends {
  user: User;
  freindship_id: number;
  is_accepted: boolean;
  is_user_from: boolean;
  blocked: boolean;
}

interface Message {
  chat_id: string;
  message: string;
  sender: string;
  receiver: string;
  timestamp: string;
}

const formatTime = (timestamp: string) =>
  new Date(timestamp).toLocaleTimeString(currentLocale(), { hour: 'numeric', minute: '2-digit' });

function formatDay(timestamp: string) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return t('common.today');
  if (date.toDateString() === yesterday.toDateString()) return t('common.yesterday');
  return date.toLocaleDateString(currentLocale(), {
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

export default function ChatMessages({ selectedChat, setChatUsers, messages, chatSocketRef }: Props) {
  const [searchedChat, setSearchedChat] = useState<Friend | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const [inputValue, setInputValue] = useState<string>('');
  const [me, setMe] = useState<string>('');

  const fetchSearchUser = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/friends`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) throw new Error('Failed to fetch data');
        const data = await res.json();
        const friendsArray = data.friends
          .filter((friend: Friends) => friend.is_accepted)
          .map((friend: Friends) => ({
            id: friend.user.id,
            username: friend.user.username,
            image_url: friend.user.image_url,
            freindship_id: friend.freindship_id,
            is_online: friend.user.is_online,
          }));

        setSearchedChat(friendsArray.find((friend: Friend) => friend.username === selectedChat));
        setMe(data.username);
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else {
      sessionExpired();
    }
  };

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [inputValue]);

  useEffect(() => {
    setIsLoading(true);
    fetchSearchUser().then(() => setIsLoading(false));
  }, [selectedChat]);

  const sendMessage = () => {
    if (inputValue.trim() !== '') {
      if (chatSocketRef.current?.readyState !== WebSocket.OPEN) {
        toast.error(t('chat.disconnected'));
        return;
      }
      chatSocketRef.current?.send(
        JSON.stringify({
          chat_id: searchedChat?.freindship_id ?? -1,
          message: inputValue,
          sender: me,
          receiver: selectedChat,
          timestamp: new Date().toISOString(),
        }),
      );
      setChatUsers((prevUsers) =>
        prevUsers.map((user) => (user.username === selectedChat ? { ...user, message_waiting: false } : user)),
      );
      setInputValue('');
    }
  };

  useEffect(() => {
    const log = chatLogRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, searchedChat]);

  const router = useRouter();

  if (isLoading && searchedChat?.username !== selectedChat) {
    return <Loader size="page" label={t('chat.opening')} />;
  }

  if (searchedChat === undefined) {
    return <p className="empty">{t('chat.unavailable')}</p>;
  }

  const conversation = (messages ?? []).filter(
    (message: Message) => Number(message.chat_id) === searchedChat.freindship_id,
  );

  return (
    <div className={styles.conversation}>
      <header className={styles.head}>
        <Avatar width={44} height={44} src={searchedChat.image_url} alt="" />
        <div className={styles.who}>
          <p className={`truncate ${styles.name}`}>{searchedChat.username}</p>
          <p className={searchedChat.is_online ? styles.online : styles.offline}>
            {searchedChat.is_online ? t('common.online') : t('common.offline')}
          </p>
        </div>
        <button type="button" className="button small" onClick={() => challenge(searchedChat.id, router.push)}>
          <FaTableTennisPaddleBall aria-hidden /> {t('chat.challenge')}
        </button>
      </header>
      <div
        className={styles.log}
        ref={chatLogRef}
        role="log"
        tabIndex={0}
        aria-label={t('access.chat.log', { name: searchedChat.username })}
      >
        {conversation.length === 0 && <p className="empty">{t('chat.hello')}</p>}
        {conversation.map((message, index) => {
          const day = formatDay(message.timestamp);
          return (
            <Fragment key={index}>
              {(index === 0 || day !== formatDay(conversation[index - 1].timestamp)) && (
                <p className={styles.day}>{day}</p>
              )}
              <p className={`${styles.message} ${message.sender === selectedChat ? '' : styles.mine}`}>
                <span className="visually-hidden">
                  {message.sender === selectedChat ? message.sender : t('access.chat.you')}:{' '}
                </span>
                <span dir="auto">{message.message}</span>
                <time dateTime={message.timestamp}>{formatTime(message.timestamp)}</time>
              </p>
            </Fragment>
          );
        })}
      </div>
      <div className={styles.composer}>
        <textarea
          className="text-input"
          dir={inputValue ? 'auto' : undefined}
          rows={1}
          placeholder={t('chat.writeTo', { name: searchedChat.username })}
          aria-label={t('chat.message')}
          maxLength={512}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
        />
        <button type="button" className={`button ${styles.send}`} aria-label={t('chat.send')} onClick={sendMessage}>
          <IoIosSend size="1.5em" />
        </button>
      </div>
    </div>
  );
}
