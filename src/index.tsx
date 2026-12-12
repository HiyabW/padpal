import React, { useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from 'react-router-dom';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { ThemeProvider } from '@mui/material/styles';
import { AuthProvider } from './context/AuthContext';
import {
  CACHE_BUSTER,
  CACHE_MAX_AGE_MS,
  queryClient,
  queryPersister,
} from './api/queryClient';
import { initCapacitorNative } from './native/capacitor';
import { createPpMuiTheme } from './theme';
import { readStoredTheme, THEME_EVENT, type ThemeMode } from './themeMode';
import './index.css';

function ThemedApp() {
  const [mode, setMode] = useState<ThemeMode>(readStoredTheme);

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<ThemeMode>).detail;
      setMode(detail === 'light' ? 'light' : 'dark');
    };
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const theme = useMemo(() => createPpMuiTheme(mode), [mode]);

  return (
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: queryPersister,
        maxAge: CACHE_MAX_AGE_MS,
        buster: CACHE_BUSTER,
      }}
    >
      <BrowserRouter basename={'/'}>
        <ThemedApp />
      </BrowserRouter>
    </PersistQueryClientProvider>
  </React.StrictMode>
);

initCapacitorNative();

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
