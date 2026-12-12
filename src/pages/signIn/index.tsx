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

function needsOnboarding(user: AuthUser | null) {
  if (!user) return false;
  if (user.isOnboarded) return false;
  return !user.gender;
}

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

  const openSignUp = () => {
    setIsSignIn(false);
    setError('');
    setPhase('auth');
  };

  const openLogIn = () => {
    setIsSignIn(true);
    setError('');
    setPhase('auth');
  };

  const backToLanding = () => {
    setError('');
    setPhase('landing');
  };

  const toggleAuthMode = () => {
    setIsSignIn((prev) => !prev);
    setError('');
  };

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
          data?.gender
            ? navigate('/feed', { replace: true })
            : navigate('/survey', { replace: true });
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
            <LandingHero onSignUp={openSignUp} onLogIn={openLogIn} />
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
