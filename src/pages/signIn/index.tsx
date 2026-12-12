/**
 * @fileoverview Sign-in page: landing hero, then the log in / sign up form. Signed-in users
 * are sent on to the feed or onboarding.
 */

import React, { startTransition, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, type AuthUser } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { hasNativeSession } from '../../api/nativeAuth';
import { sendPhoneCode } from '../onboarding/submit';
import AuthForm, { type AuthSubmitPayload } from './components/AuthForm';
import LandingHero from './components/LandingHero';
import { writeSignupOtpHandoff } from './signupOtpHandoff';
import './styles.css';

/**
 * Whether a signed-in user still has to finish onboarding.
 * @param user - Signed-in user.
 * @returns True when not onboarded and no gender is saved yet.
 */
function needsOnboarding(user: AuthUser | null) {
  if (!user) return false;
  if (user.isOnboarded) return false;
  return !user.gender;
}

/**
 * Sign-in screen.
 * @returns The page, or null while redirecting a signed-in user.
 */
function SignIn() {
  const navigate = useNavigate();
  const { user, loading, refreshUser } = useAuth();
  const [phase, setPhase] = useState<'landing' | 'auth'>('landing');
  const [isSignIn, setIsSignIn] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resumingSession] = useState(hasNativeSession);

  useEffect(() => {
    if (resumingSession) void import('../feed');
  }, [resumingSession]);

  useEffect(() => {
    if (loading || !user) return;
    // Transition keeps this screen up while the next route's chunk loads, so no spinner flashes.
    startTransition(() => {
      navigate(needsOnboarding(user) ? '/survey' : '/feed', { replace: true });
    });
  }, [loading, user, navigate]);

  /**
   * Shows the auth form in log in or sign up mode.
   * @param signingIn - True for log in, false for sign up.
   */
  const openAuth = (signingIn: boolean) => {
    setIsSignIn(signingIn);
    setError('');
    setPhase('auth');
  };

  /**
   * Returns to the landing hero.
   */
  const backToLanding = () => {
    setError('');
    setPhase('landing');
  };

  /**
   * Switches the form between log in and sign up.
   */
  const toggleAuthMode = () => {
    setIsSignIn((prev) => !prev);
    setError('');
  };

  /**
   * Routes a valid form submission to log in or sign up.
   * @param payload - Form values and which mode was submitted.
   */
  const handleAuthSubmit = ({
    name,
    password,
    phone,
    login,
    isSignIn: signingIn,
  }: AuthSubmitPayload) => {
    if (signingIn) {
      signInUser(login, password);
    } else {
      signUpUser({ name, password, phone });
    }
  };

  /**
   * Logs in, refreshes the user and goes to the feed (or onboarding when unfinished).
   * @param login - Phone number or username.
   * @param password - Password.
   */
  function signInUser(login: string, password: string) {
    setIsLoading(true);
    setError('');
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    })
      .then((response) => response.json())
      .then(async (data) => {
        if (data?.id) {
          await refreshUser();
          navigate(data?.gender ? '/feed' : '/survey', { replace: true });
        } else {
          setError(data?.error?.message || 'Login failed');
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error:', err);
        setIsLoading(false);
      });
  }

  /**
   * Registers, pre-sends the phone code for onboarding, and goes to onboarding.
   * @param fields - name, password and phone.
   */
  function signUpUser({
    name,
    password,
    phone,
  }: {
    name: string;
    password: string;
    phone: string;
  }) {
    setIsLoading(true);
    setError('');
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ password, phone, name }),
    })
      .then((response) => response.json())
      .then(async (data) => {
        if (data?.id) {
          let otpPreSent = false;
          let otpSendError = '';
          try {
            await sendPhoneCode(phone);
            otpPreSent = true;
          } catch (sendError) {
            otpSendError =
              sendError instanceof Error
                ? sendError.message
                : 'Could not send verification code';
          }

          writeSignupOtpHandoff({ phone, otpPreSent, otpSendError });
          await refreshUser();
          navigate('/survey', { replace: true });
        } else {
          setError(data?.error?.message || 'Sign up failed');
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error:', err);
        setIsLoading(false);
      });
  }

  if (user || (loading && resumingSession)) {
    return null;
  }

  return (
    <div
      className={`pp-sign-in pp-viewport-lock${isLoading ? ' pp-sign-in--loading' : ''}`}
    >
      <div className="pp-sign-in__shell">
        <div key={phase} className="pp-sign-in__phase">
          {phase === 'landing' ? (
            <LandingHero onSignUp={() => openAuth(false)} onLogIn={() => openAuth(true)} />
          ) : (
            <AuthForm
              isSignIn={isSignIn}
              isLoading={isLoading}
              error={error}
              onBack={backToLanding}
              onToggleMode={toggleAuthMode}
              onSubmit={handleAuthSubmit}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default SignIn;
