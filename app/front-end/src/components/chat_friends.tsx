'use client';
import styles from './styles/chat_friends.module.css';
import { useEffect, useState } from 'react';
import { CiSearch } from 'react-icons/ci';
import Cookies from 'js-cookie';
import { sessionExpired } from '@/utils/notify';
import UserChat from './user_chat';
import Loader from '@/components/Loader/Loader';

interface Users {
  id: number;
  username: string;
  image_url: string;
  message_waiting: boolean;
}

interface Message {
  chat_id: string;
  message: string;
  sender: string;
  receiver: string;
  timestamp: string;
}

interface User {
  id: number;
  username: string;
  image_url: string;
  message_waiting: boolean;
}

interface Friend_ {
  user: User;
  is_accepted: boolean;
  is_user_from: boolean;
  blocked: boolean;
}

interface LastMesg {
  username: string;
  message: string;
  time: string;
}

interface Props {
  setShow: React.Dispatch<React.SetStateAction<boolean>>;
  setAbout: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedChat: React.Dispatch<React.SetStateAction<string>>;
  setChatUsers: React.Dispatch<React.SetStateAction<Users[]>>;
  fullscreen: boolean;
  chatUsers: Users[];
  selectedChat: string;
  messages: Message[];
}

export default function ChatFriends({
  setSelectedChat,
  setShow,
  setAbout,
  setChatUsers,
  fullscreen,
  chatUsers,
  selectedChat,
  messages,
}: Props) {
  const [usersLastMessage, setUsersLastMessage] = useState<LastMesg[]>([]);
  const [search, setSearch] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const handleAbout = () => setAbout(true);
  const handleShow = () => setShow(true);
  const handleChat = (username: string) => setSelectedChat(username);

  const fetchUsersData = async () => {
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
          .filter((friend: Friend_) => friend.is_accepted)
          .map((friend: Friend_) => ({
            id: friend.user.id,
            username: friend.user.username,
            image_url: friend.user.image_url,
            message_waiting: false,
          }));
        setChatUsers(friendsArray);
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else {
      sessionExpired();
    }
  };

  const formatDate = (timestamp: string): string => {
    if (timestamp === 'now') return timestamp;

    const date = new Date(timestamp);
    const now = new Date();

    if (date.toDateString() === now.toDateString()) {
      return `${('0' + date.getHours()).slice(-2)}:${('0' + date.getMinutes()).slice(-2)}`;
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday, ${('0' + date.getHours()).slice(-2)}:${('0' + date.getMinutes()).slice(-2)}`;
    }

    const day = ('0' + date.getDate()).slice(-2);
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const year = date.getFullYear();
    const time = `${('0' + date.getHours()).slice(-2)}:${('0' + date.getMinutes()).slice(-2)}`;
    return `${day}/${month}/${year}, ${time}`;
  };

  useEffect(() => {
    fetchUsersData().then(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    const newMessages = chatUsers
      .map((friend: User) => {
        const lastMessage = messages
          .filter((msg: Message) => msg.receiver === friend.username || msg.sender === friend.username)
          .at(-1);
        return lastMessage
          ? { username: friend.username, message: lastMessage.message, time: lastMessage.timestamp }
          : null;
      })
      .filter((msg): msg is LastMesg => msg !== null);

    setUsersLastMessage(newMessages);
  }, [messages, chatUsers]);

  const visibleUsers = chatUsers.filter((friend: User) => friend.username.toLowerCase().includes(search.toLowerCase()));

  return (
    <section className={styles.friends}>
      <h1 className="page-title">Chat</h1>
      <input
        className="text-input"
        type="search"
        aria-label="Search friends"
        placeholder="Search friends"
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className={styles.list}>
        {visibleUsers.map((friend: User) => {
          const last = usersLastMessage.find((msg: LastMesg) => msg.username === friend.username);
          return (
            <UserChat
              key={friend.id}
              username={friend.username}
              image_url={friend.image_url}
              waiting_msg={friend.message_waiting}
              selected={friend.username === selectedChat}
              fullscreen={fullscreen}
              handleChat={handleChat}
              handleShow={handleShow}
              handleAbout={handleAbout}
              setChatUsers={setChatUsers}
              last_message={last?.message ?? 'No messages yet'}
              time={last ? formatDate(last.time) : ''}
            />
          );
        })}
        {/* The chat that is opening shows its own loader */}
        {isLoading && selectedChat === 'none' && <Loader label="Loading your friends" />}
        {!isLoading && visibleUsers.length === 0 && (
          <p className="empty">{search ? 'No friend matches that name.' : 'Add a friend to start chatting.'}</p>
        )}
      </div>
    </section>
  );
}
