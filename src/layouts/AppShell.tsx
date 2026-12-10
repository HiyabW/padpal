import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { BottomNavBar } from '../components/nav';
import { destroyChatSocket, ensureChatSocketConnected } from '../api/socket';
import './AppShell.css';

type AppShellProps = {
  showChatBadge?: boolean;
};

function AppShell({ showChatBadge = false }: AppShellProps) {
  useEffect(() => {
    ensureChatSocketConnected();
    return () => destroyChatSocket();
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