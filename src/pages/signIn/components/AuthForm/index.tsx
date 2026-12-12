/**
 * @fileoverview Log in / sign up form with phone or username login, inline validation
 * and a show-password toggle.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FormField, PrimaryButton, TextInput } from '../../../../components/ui';
import './styles.css';

type PasswordToggleProps = {
  visible: boolean;
  onToggle: () => void;
};

type LoginMethod = 'phone' | 'username';

const PHONE_SYMBOLS = /[-’/`~!#*$@_%+=.,^&(){}[\]|;:”<>?\\]/;
const US_PHONE_DIGITS = 10;
const MIN_PASSWORD_LENGTH = 5;

/**
 * Eye button that shows or hides the password.
 * @param props - visible flag and onToggle.
 * @returns The toggle button.
 */
function PasswordToggle({ visible, onToggle }: PasswordToggleProps) {
  return (
    <button
      type="button"
      className="pp-sign-in-form__password-toggle"
      onClick={onToggle}
      aria-label={visible ? 'Hide password' : 'Show password'}
    >
      {visible ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3 3l18 18M10.58 10.58A2 2 0 0012 15a2 2 0 001.41-3.41M9.88 5.09A10.94 10.94 0 0112 5c5 0 9.27 3.11 11 7.5a11.8 11.8 0 01-2.16 3.19M6.61 6.61A11.73 11.73 0 001 12.5C2.73 16.89 7 20 12 20a11.6 11.6 0 004.39-.84"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M1 12.5C2.73 7.11 7 4 12 4s9.27 3.11 11 7.5c-1.73 4.39-6 7.5-11 7.5S2.73 16.89 1 12.5z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle cx="12" cy="12.5" r="3" stroke="currentColor" strokeWidth="1.75" />
        </svg>
      )}
    </button>
  );
}

/**
 * Whether a phone number is 10 digits with no letters or symbols and no leading 0.
 * @param phone - Phone number as typed.
 * @returns True when valid.
 */
function isValidPhone(phone: string) {
  return (
    Boolean(phone) &&
    !/[a-zA-Z]/.test(phone) &&
    !PHONE_SYMBOLS.test(phone) &&
    phone.length === US_PHONE_DIGITS &&
    phone.at(0) !== '0'
  );
}

export type AuthSubmitPayload = {
  name: string;
  password: string;
  phone: string;
  login: string;
  isSignIn: boolean;
};

export type AuthFormProps = {
  isSignIn: boolean;
  isLoading: boolean;
  error: string;
  onBack: () => void;
  onToggleMode: () => void;
  onSubmit: (payload: AuthSubmitPayload) => void;
};

/**
 * Auth form for either mode; validates before calling onSubmit.
 * @param props - Mode, loading and error state, and the back, toggle and submit handlers.
 * @returns The form.
 */
function AuthForm({
  isSignIn,
  isLoading,
  error,
  onBack,
  onToggleMode,
  onSubmit,
}: AuthFormProps) {
  const [name, setName] = useState('');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('phone');
  const [username, setUsername] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nameError, setNameError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  /**
   * Checks every field for the current mode, shows errors, and submits when all pass.
   */
  const validate = () => {
    let valid = true;

    if (isSignIn) {
      if (loginMethod === 'phone') {
        if (!isValidPhone(loginPhone)) {
          setLoginError(
            PHONE_SYMBOLS.test(loginPhone)
              ? 'Please only include numbers.'
              : 'Please enter a valid phone number.'
          );
          valid = false;
        } else {
          setLoginError('');
        }
      } else if (!username.trim()) {
        setLoginError('Enter your username.');
        valid = false;
      } else {
        setLoginError('');
      }
    } else {
      if (
        !name ||
        name.length < 2 ||
        /\d/g.test(name) ||
        PHONE_SYMBOLS.test(name) ||
        /\p{Emoji}/u.test(name)
      ) {
        setNameError('Please enter a valid name.');
        valid = false;
      } else {
        setNameError('');
      }

      if (!isValidPhone(phone)) {
        setPhoneError(
          PHONE_SYMBOLS.test(phone)
            ? 'Please only include numbers.'
            : 'Please enter a valid phone number.'
        );
        valid = false;
      } else {
        setPhoneError('');
      }
    }

    if (!password || password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      valid = false;
    } else {
      setPasswordError('');
    }

    if (!valid) return;

    const login =
      loginMethod === 'phone' ? loginPhone.trim() : username.trim().replace(/^@/, '');

    onSubmit({ name, password, phone, login, isSignIn });
  };

  const canSubmit = isSignIn
    ? password.length > 0 &&
      (loginMethod === 'phone' ? loginPhone.length > 0 : username.trim().length > 0)
    : name.length > 0 && password.length > 0 && phone.length > 0;

  return (
    <div className="pp-sign-in-form">
      <button type="button" className="pp-sign-in-form__back" onClick={onBack} aria-label="Back">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15 18l-6-6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className="pp-sign-in-form__content">
        <h1 className="pp-sign-in__title pp-sign-in-form__title">
          {isSignIn ? 'Log In' : 'Sign Up'}
        </h1>
        <p className="pp-sign-in-form__subtitle">
          {isSignIn
            ? 'Use your phone number or username to continue.'
            : 'Create your account to get started.'}
        </p>

        {error ? (
          <p className="pp-sign-in-form__error-banner" role="alert">
            {error}
          </p>
        ) : null}

        <form
          className="pp-sign-in-form__fields"
          onSubmit={(event) => {
            event.preventDefault();
            validate();
          }}
          noValidate
        >
          {isSignIn ? (
            <>
              <div
                className="pp-sign-in-form__segments"
                role="tablist"
                aria-label="Log in with"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMethod === 'phone'}
                  className={`pp-sign-in-form__segment${
                    loginMethod === 'phone' ? ' pp-sign-in-form__segment--active' : ''
                  }`}
                  onClick={() => {
                    setLoginMethod('phone');
                    setLoginError('');
                  }}
                >
                  Phone
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMethod === 'username'}
                  className={`pp-sign-in-form__segment${
                    loginMethod === 'username' ? ' pp-sign-in-form__segment--active' : ''
                  }`}
                  onClick={() => {
                    setLoginMethod('username');
                    setLoginError('');
                  }}
                >
                  Username
                </button>
              </div>

              {loginMethod === 'phone' ? (
                <FormField id="login-phone" label="Phone number" error={loginError}>
                  <TextInput
                    id="login-phone"
                    name="login-phone"
                    type="tel"
                    inputMode="numeric"
                    value={loginPhone}
                    onChange={(e) =>
                      setLoginPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="6619772543"
                    autoComplete="tel"
                    error={Boolean(loginError)}
                  />
                </FormField>
              ) : (
                <FormField id="login-username" label="Username" error={loginError}>
                  <TextInput
                    id="login-username"
                    name="login-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="yourname"
                    autoComplete="username"
                    error={Boolean(loginError)}
                  />
                </FormField>
              )}
            </>
          ) : (
            <>
              <FormField id="name" label="First Name" error={nameError}>
                <TextInput
                  id="name"
                  name="name"
                  value={name}
                  onChange={(e) =>
                    setName(
                      e.target.value.charAt(0).toUpperCase().trim() +
                        e.target.value.slice(1).trim()
                    )
                  }
                  placeholder="John"
                  autoComplete="name"
                  error={Boolean(nameError)}
                />
              </FormField>

              <FormField id="phone" label="Phone Number" error={phoneError}>
                <TextInput
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="6619772543"
                  autoComplete="tel"
                  error={Boolean(phoneError)}
                />
              </FormField>
            </>
          )}

          <FormField id="password" label="Password" error={passwordError}>
            <TextInput
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete={isSignIn ? 'current-password' : 'new-password'}
              error={Boolean(passwordError)}
              endAdornment={
                <PasswordToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((prev) => !prev)}
                />
              }
            />
          </FormField>

          <PrimaryButton
            type="submit"
            variant="primary"
            fullWidth
            loading={isLoading}
            disabled={!canSubmit}
          >
            {isSignIn ? 'Log In' : 'Sign Up'}
          </PrimaryButton>
        </form>

        <p className="pp-sign-in-form__toggle">
          {isSignIn ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button type="button" className="pp-sign-in-form__toggle-btn" onClick={onToggleMode}>
            {isSignIn ? 'Sign Up' : 'Log In'}
          </button>
        </p>

        {!isSignIn ? (
          <p className="pp-sign-in__legal pp-sign-in-form__legal">
            By signing up, you are agreeing to our{' '}
            <Link to="/terms" className="pp-sign-in__legal-link">
              terms and conditions
            </Link>{' '}
            and acknowledge to our{' '}
            <Link to="/terms" className="pp-sign-in__legal-link">
              privacy policy
            </Link>
            .
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default AuthForm;
