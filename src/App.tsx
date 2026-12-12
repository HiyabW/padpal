/**
 * @fileoverview Root routes: sign-in and onboarding outside the app shell, lazy-loaded tabs inside it.
 */

import './App.css';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import React, { Suspense, useEffect } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import { apiFetch } from './api/client';
import { useAuth } from './context/AuthContext';
import { setAppNavigate, ROUTES } from './navigation';
import { AppShell } from './layouts';
import { registerUniversalLinkHandler } from './native/deepLinks';

/** Proactive session refresh interval, shorter than the access token lifetime. */
const TOKEN_REFRESH_INTERVAL_MS = 45 * 60 * 1000;

const Feed = React.lazy(() => import('./pages/feed'));
const Chat = React.lazy(() => import('./pages/chat'));
const ViewProfile = React.lazy(() => import('./pages/viewProfile'));
const Survey = React.lazy(() => import('./pages/onboarding'));
const SignIn = React.lazy(() => import('./pages/signIn'));
const Rooms = React.lazy(() => import('./pages/rooms'));

/**
 * Registers router navigation for non-React modules, refreshes the session periodically while
 * signed in, and renders the routes.
 * @returns The routed app.
 */
function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    setAppNavigate(navigate);
    const unregisterLinks = registerUniversalLinkHandler(navigate);
    return () => {
      setAppNavigate(null);
      unregisterLinks();
    };
  }, [navigate]);

  useEffect(() => {
    if (!user) return;

    const timer = setInterval(() => {
      apiFetch('/auth/refreshToken', { method: 'POST' }).catch(() => {});
    }, TOKEN_REFRESH_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [user, location.pathname]);

  return (
    <div className="App">
      <Suspense fallback={
        <div className="centeredDiv" style={{ height: '100%', background: 'var(--pp-color-bg-app)' }}>
          <CircularProgress color="inherit" />
        </div>
      }>
        <Routes>
          <Route path={ROUTES.SIGN_IN} element={<SignIn />} />
          <Route path={ROUTES.SURVEY} element={<Survey />} />
          <Route element={<AppShell />}>
            <Route path={ROUTES.FEED} element={<Feed />} />
            <Route path={ROUTES.CHAT} element={<Chat />} />
            <Route path={ROUTES.VIEW_PROFILE} element={<ViewProfile />} />
            <Route path={ROUTES.ROOMS} element={<Rooms />} />
          </Route>
        </Routes>
      </Suspense>
    </div>
  );
}

export default App;
