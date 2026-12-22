'use client';

import React, { createContext, useEffect, useState, ReactNode, useContext } from 'react';
import Cookies from 'js-cookie';

interface WebSocketContextValue {
  socket: WebSocket | null;
}

interface WebSocketProviderProps {
  children: ReactNode;
}

const WebSocketContext = createContext<WebSocketContextValue>({
  socket: null,
});

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<WebSocket | null>(null);

  useEffect(() => {
    const access = Cookies.get('access');
    const newSocket = new WebSocket(`${process.env.NEXT_PUBLIC_BACKEND_WS_HOST}/ws/user_data?token=${access}`);
    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  return <WebSocketContext.Provider value={{ socket }}>{children}</WebSocketContext.Provider>;
};

export const useGlobalContext = () => useContext(WebSocketContext);
