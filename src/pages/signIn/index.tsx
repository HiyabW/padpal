import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import AuthForm, { type AuthSubmitPayload } from './components/AuthForm';
import LandingHero from './components/LandingHero';
import './styles.css';

function SignIn() {
  const navigate = useNavigate();
  const { user, loading, refreshUser } = useAuth();
  const [phase, setPhase] = useState<'landing' | 'auth'>('landing');
  const [isSignIn, setIsSignIn] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) {
      navigate('/feed', { replace: true });
    }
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
    email,
    password,
    phone,
    isSignIn: signingIn,
  }: AuthSubmitPayload) => {
    if (signingIn) {
      signInUser(email, password);
    } else {
      signUpUser({ name, email, password, phone });
    }
  };

  function signInUser(email: string, password: string) {
    setIsLoading(true);
    setError('');
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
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
    email,
    password,
    phone,
  }: {
    name: string;
    email: string;
    password: string;
    phone: string;
  }) {
    setIsLoading(true);
    setError('');
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, phone, name }),
    })
      .then((response) => response.json())
      .then(async (data) => {
        if (data?.id) {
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

  if (!loading && user) {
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
