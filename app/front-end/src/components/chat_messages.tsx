'use client';
import styles from './styles/chat_messages.module.css';
import Cookies from 'js-cookie';

import { FaTableTennisPaddleBall } from 'react-icons/fa6';
import { IoIosSend } from 'react-icons/io';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';

import { useRouter } from 'next/navigation';
import Avatar from '@/components/Avatar/Avatar';
import Loader from '@/components/Loader/Loader';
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

export default function ChatMessages({ selectedChat, setChatUsers, messages, chatSocketRef }: Props) {
  const [searchedChat, setSearchedChat] = useState<Friend | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const [inputValue, setInputValue] = useState<string>('');
  const [myId, setMyId] = useState<number>(-1);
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
        setMyId(data.id);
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
        toast.error('Chat is disconnected. Reload the page to reconnect.');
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

  const SocketRef = useRef<WebSocket | null>(null);
  const router = useRouter();

  const handlePrivateGame = () => {
    if (searchedChat) {
      const access = Cookies.get('access');
      if (access) {
        const url = `${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/pingpong/private/?token=${access}&private=${
          myId + '_' + searchedChat.id
        }`;
        const ws = new WebSocket(url);
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.message.action === 'generated') {
            router.push(`/game/RemoteMatchGame/?room=${data.message.room_name}`);
          } else if (data.message.action === 'error') {
            toast.error(data.message.error);
          }
          ws.close();
        };
      }
    }
  };

  if (isLoading && searchedChat?.username !== selectedChat) {
    return <Loader size="page" label="Opening the chat" />;
  }

  if (searchedChat === undefined) {
    return <p className="empty">This chat isn’t available.</p>;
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
            {searchedChat.is_online ? 'Online' : 'Offline'}
          </p>
        </div>
        <button type="button" className="button small" onClick={() => handlePrivateGame()}>
          <FaTableTennisPaddleBall aria-hidden /> Challenge
        </button>
      </header>
      <div className={styles.log} ref={chatLogRef}>
        {conversation.length === 0 && <p className="empty">No messages yet. Say hello.</p>}
        {conversation.map((message, index) => (
          <p key={index} className={`${styles.message} ${message.sender === selectedChat ? '' : styles.mine}`}>
            {message.message}
          </p>
        ))}
      </div>
      <div className={styles.composer}>
        <textarea
          className="text-input"
          rows={1}
          placeholder={`Message ${searchedChat.username}`}
          aria-label="Message"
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
        <button type="button" className={`button ${styles.send}`} aria-label="Send" onClick={sendMessage}>
          <IoIosSend size="1.5em" />
        </button>
      </div>
    </div>
  );
}
