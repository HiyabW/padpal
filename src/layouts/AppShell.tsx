import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNavBar } from '../components/nav';
import {
  clearChatUnreadHintHandler,
  destroyChatSocket,
  ensureChatSocketConnected,
  setChatUnreadHintHandler,
} from '../api/socket';
import './AppShell.css';

function AppShell() {
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);
  const [showChatBadge, setShowChatBadge] = useState(false);

  useEffect(() => {
    pathnameRef.current = location.pathname;
    if (location.pathname === '/chat') {
      setShowChatBadge(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    ensureChatSocketConnected();
    setChatUnreadHintHandler(() => {
      if (pathnameRef.current !== '/chat') {
        setShowChatBadge(true);
      }
    });

    return () => {
      clearChatUnreadHintHandler();
      destroyChatSocket();
    };
  }, []);

  return (
    <div className="pp-app-shell">
      <main className="pp-app-shell__main">
        <Outlet />
      </main>
      <BottomNavBar showChatBadge={showChatBadge} />
    </div>
  );
}

export default AppShell;
