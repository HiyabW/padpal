/**
 * @fileoverview Signed-in app shell: page outlet with an enter animation, the bottom nav, and
 * the realtime connection with its unread-chat badge.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNavBar } from '../components/nav';
import { useAuth } from '../context/AuthContext';
import {
  clearChatUnreadHintHandler,
  destroyChatSocket,
  ensureChatSocketConnected,
  setChatUnreadHintHandler,
} from '../api/socket';
import { useQueryCacheSync } from './useQueryCacheSync';
import './AppShell.css';

/**
 * Renders the signed-in layout and owns the realtime connection while authenticated.
 * @returns The shell element.
 */
function AppShell() {
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const pathnameRef = useRef(location.pathname);
  const mainRef = useRef<HTMLElement>(null);
  const [showChatBadge, setShowChatBadge] = useState(false);
  useQueryCacheSync(isAuthenticated && user?.id ? String(user.id) : null);

  useEffect(() => {
    pathnameRef.current = location.pathname;
    if (location.pathname === '/chat') {
      setShowChatBadge(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    main.classList.remove('pp-app-shell__main--enter');
    void main.offsetWidth;
    main.classList.add('pp-app-shell__main--enter');
  }, [location.pathname]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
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
  }, [isAuthenticated]);

  return (
    <div className="pp-app-shell">
      <main ref={mainRef} className="pp-app-shell__main">
        <Outlet />
      </main>
      <BottomNavBar showChatBadge={showChatBadge} />
    </div>
  );
}

export default AppShell;
