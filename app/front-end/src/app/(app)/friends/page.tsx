'use client';
import styles from './style.module.css';
import ChatAbout from '@/components/chat_about';
import ChatFriends from '@/components/chat_friends';
import ChatMessages from '@/components/chat_messages';
import { useEffect, useState, useRef } from 'react';
import Modal from 'react-bootstrap/Modal';
import Offcanvas from 'react-bootstrap/Offcanvas';
import Cookies from 'js-cookie';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { PiChatsFill } from 'react-icons/pi';
import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';
import { fromServer } from '@/lib/serverWords';
import { t } from '@/lib/text';

interface Users {
  id: number;
  username: string;
  image_url: string;
  message_waiting: boolean;
}

interface Message {
  message_id?: number;
  chat_id: string;
  message: string;
  sender: string;
  receiver: string;
  timestamp: string;
}

export default function () {
  const chatSocketRef = useRef<WebSocket | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();

  const [show, setShow] = useState(false);
  const [showAbout, setAbout] = useState(false);
  const [selectedChat, setSelectedChat] = useState<string>('none');
  const [chatUsers, setChatUsers] = useState<Users[]>([]);
  const [fullscreen, setFullscreen] = useState(window.innerWidth <= 768 ? true : false);
  const [messages, setMessages] = useState<Message[]>([]);
  // The socket outlives a change of chat, so it reads the open one from here
  const selectedChatRef = useRef<string>(selectedChat);
  selectedChatRef.current = selectedChat;

  const handleClose = () => setAbout(false);

  const fetchUserMessages = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/messages`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) throw new Error('Failed to fetch data');
        const data = await res.json();
        const storedMessages = data.messages
          .map((msg: any) => ({
            message_id: msg.messages_id,
            // No chat id once the two players are no longer friends
            chat_id: msg.chat_id?.toString() ?? '',
            message: msg.message_content,
            sender: msg.sender,
            receiver: msg.receiver,
            timestamp: msg.message_date,
          }))
          .reverse();
        // Keep the messages that arrived while the history was loading
        setMessages((live) => [
          ...storedMessages,
          ...live.filter((msg) => !storedMessages.some((stored: Message) => stored.message_id === msg.message_id)),
        ]);
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else {
      sessionExpired();
    }
  };

  const startChatting = () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const newChatSocket = new WebSocket(`${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/chat/lobby?token=${access}`);

        newChatSocket.onmessage = (e: MessageEvent) => {
          const data = JSON.parse(e.data);
          if (data.error) {
            toast.error(fromServer(data.error));
            return;
          }
          setMessages((prevMessages) =>
            prevMessages.some((msg) => msg.message_id === data.message_id) ? prevMessages : [...prevMessages, data],
          );
          // Our own messages come back too, and we are never in our list of friends
          if (data.sender !== selectedChatRef.current) {
            setChatUsers((prevUsers) =>
              prevUsers.map((user) => (user.username === data.sender ? { ...user, message_waiting: true } : user)),
            );
          }
        };

        newChatSocket.onclose = () => {
          // // console.error('Chat socket closed');
        };

        chatSocketRef.current = newChatSocket;

        return () => {
          newChatSocket.close();
        };
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    }
  };

  useEffect(() => {
    fetchUserMessages();
  }, []);

  useEffect(() => {
    if (window.innerWidth > 768 && show) setShow(false);
  }, [window.innerWidth]);

  useEffect(() => {
    const usernameParam = searchParams.get('username');
    if (usernameParam) {
      setSelectedChat(usernameParam);
      if (fullscreen) setShow(true);
    }
  }, [searchParams]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) setFullscreen(true);
      else setFullscreen(false);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup: remove the event listener when the component unmounts
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []); // Empty dependency array ensures the effect runs only once on mount

  useEffect(() => startChatting(), []);

  const conversation = (
    <ChatMessages
      selectedChat={selectedChat}
      setChatUsers={setChatUsers}
      chatSocketRef={chatSocketRef}
      messages={messages}
    />
  );

  return (
    <div className={styles.layout}>
      <ChatFriends
        selectedChat={selectedChat}
        setSelectedChat={setSelectedChat}
        setShow={setShow}
        setAbout={setAbout}
        fullscreen={fullscreen}
        chatUsers={chatUsers}
        setChatUsers={setChatUsers}
        messages={messages}
      />
      <section className={styles.chat}>
        {selectedChat === 'none' ? (
          <div className={styles.placeholder}>
            <PiChatsFill size="2.4em" color="var(--red)" aria-hidden />
            <p>{t('chat.pick')}</p>
          </div>
        ) : (
          conversation
        )}
      </section>
      <aside className={styles.about}>
        <ChatAbout quiet selectedChat={selectedChat} handleClose={handleClose} />
      </aside>

      <Modal
        contentClassName={styles.modal}
        show={show}
        fullscreen="md-down"
        onHide={() => setShow(false)}
        aria-labelledby="chat-title"
      >
        <Modal.Header closeButton closeVariant="white">
          <span id="chat-title" className="panel-title">
            {t('chat.title')}
          </span>
        </Modal.Header>
        <Modal.Body className="p-0">{conversation}</Modal.Body>
      </Modal>
      <Offcanvas show={showAbout} onHide={handleClose} placement="end" aria-label={t('chat.about')}>
        <ChatAbout selectedChat={selectedChat} handleClose={handleClose} />
      </Offcanvas>
    </div>
  );
}
