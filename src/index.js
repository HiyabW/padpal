import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import posthog from 'posthog-js';
import theme from './theme';
import './index.css';

// Keep these as direct `process.env.X` references so webpack DefinePlugin can inline them.
const POSTHOG_PROJECT_TOKEN = process.env.REACT_APP_POSTHOG_PROJECT_TOKEN;
const POSTHOG_HOST = process.env.REACT_APP_POSTHOG_HOST;

if (POSTHOG_PROJECT_TOKEN && POSTHOG_HOST) {
  posthog.init(POSTHOG_PROJECT_TOKEN, {
    api_host: POSTHOG_HOST,
    defaults: '2025-05-24',
    // Global exception autocapture: hooks window.onerror and unhandledrejection
    capture_exceptions: true,
    // Log capture: only explicit posthog.logger calls are sent (console autocapture stays off)
    logs: {
      serviceName: 'padpal-web',
      environment: process.env.NODE_ENV,
    },
  });
} else if (process.env.NODE_ENV !== 'production') {
  [
    ['REACT_APP_POSTHOG_PROJECT_TOKEN', POSTHOG_PROJECT_TOKEN],
    ['REACT_APP_POSTHOG_HOST', POSTHOG_HOST],
  ]
    .filter(([, value]) => !value)
    .forEach(([name]) => {
      console.error(
        new Error(
          `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`
        )
      );
    });
}

console.log("ROOT: ", document.getElementById('root'))
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter basename={'/'}>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
