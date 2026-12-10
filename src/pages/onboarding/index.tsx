import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import OnboardingShell from './OnboardingShell';
import {
  DEFAULT_AGE_PREFS,
  DEFAULT_BUDGET,
  ONBOARDING_STEPS,
  ageFromBirthday,
  isValidPhone,
  isValidPhoneCode,
  isValidUsername,
} from './steps';
import BirthdayStep from './steps/BirthdayStep';
import CityStep from './steps/CityStep';
import GenderPrefsStep from './steps/GenderPrefsStep';
import GenderStep from './steps/GenderStep';
import PhoneStep from './steps/PhoneStep';
import PhoneVerifyStep from './steps/PhoneVerifyStep';
import RangeStep from './steps/RangeStep';
import UsernameStep from './steps/UsernameStep';
import {
  checkUsernameAvailable,
  sendPhoneCode,
  submitSlimSurvey,
  verifyPhoneCode,
} from './submit';
import type { OnboardingAnswers } from './types';

const INITIAL_ANSWERS: OnboardingAnswers = {
  age: null,
  agePreferences: { ...DEFAULT_AGE_PREFS },
  city: [],
  budget: { ...DEFAULT_BUDGET },
  gender: '',
  genderPreferences: [],
  username: '',
  phone: '',
  phoneCode: '',
  phoneVerified: false,
};

const RESEND_COOLDOWN_SEC = 30;

/**
 * Slim onboarding (KAN-11) — replaces the 16-step survey for new signups.
 * Route stays `/survey` so existing post-register redirects keep working.
 *
 * Dev-only: `/survey?preview=1` skips auth so mockups can be visually QA'd.
 */
function Onboarding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const previewMode =
    process.env.NODE_ENV === 'development' && searchParams.get('preview') === '1';
  const { user, loading, refreshUser } = useAuth();
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>(INITIAL_ANSWERS);
  const [usernameError, setUsernameError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [phoneCodeError, setPhoneCodeError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const step = ONBOARDING_STEPS[stepIndex];
  const progress = ((stepIndex + 1) / ONBOARDING_STEPS.length) * 100;

  useEffect(() => {
    if (previewMode) return;
    if (!loading && !user) {
      navigate('/', { replace: true });
    }
  }, [loading, user, navigate, previewMode]);

  useEffect(() => {
    if (user?.phone && !answers.phone) {
      setAnswers((prev) => ({
        ...prev,
        phone: String(user.phone),
        phoneVerified: Boolean(user.phoneVerifiedAt),
      }));
    }
  }, [user, answers.phone]);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const canContinue = useMemo(() => {
    switch (step.kind) {
      case 'birthday':
        return Boolean(answers.age && ageFromBirthday(answers.age) >= 18);
      case 'agePreferences':
        return (
          answers.agePreferences.min >= 18 &&
          answers.agePreferences.max <= 60 &&
          answers.agePreferences.min <= answers.agePreferences.max
        );
      case 'gender':
        return Boolean(answers.gender);
      case 'genderPreferences':
        return answers.genderPreferences.length > 0;
      case 'city':
        return answers.city.length > 0;
      case 'budget':
        return (
          answers.budget.min >= 0 &&
          answers.budget.max <= 10000 &&
          answers.budget.min <= answers.budget.max
        );
      case 'username':
        return isValidUsername(answers.username);
      case 'phone':
        return isValidPhone(answers.phone);
      case 'phoneVerify':
        return isValidPhoneCode(answers.phoneCode) || answers.phoneVerified;
      default:
        return false;
    }
  }, [answers, step.kind]);

  const goBack = () => {
    if (stepIndex === 0) return;
    setSubmitError('');
    setPhoneCodeError('');
    setStepIndex((index) => index - 1);
  };

  const startPhoneVerification = async (phone: string) => {
    if (previewMode) {
      setResendSeconds(RESEND_COOLDOWN_SEC);
      return;
    }
    await sendPhoneCode(phone);
    setResendSeconds(RESEND_COOLDOWN_SEC);
  };

  const goNext = async () => {
    if (!canContinue || submitting) return;
    setSubmitError('');

    if (step.kind === 'username') {
      setUsernameError('');
      try {
        const available = await checkUsernameAvailable(answers.username);
        if (!available) {
          setUsernameError('That username is taken. Try another.');
          return;
        }
      } catch {
        // Soft-fail availability probe; submit still enforces uniqueness.
      }
    }

    if (step.kind === 'phone') {
      if (!isValidPhone(answers.phone)) {
        setPhoneError('Enter a valid 10-digit phone number.');
        return;
      }

      if (answers.phoneVerified) {
        setStepIndex((index) => index + 1);
        return;
      }

      setSubmitting(true);
      setPhoneError('');
      try {
        await startPhoneVerification(answers.phone);
        setAnswers((prev) => ({ ...prev, phoneCode: '', phoneVerified: false }));
        setStepIndex((index) => index + 1);
      } catch (error) {
        setPhoneError(
          error instanceof Error ? error.message : 'Could not send verification code'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (step.kind === 'phoneVerify') {
      if (answers.phoneVerified) {
        setStepIndex((index) => index + 1);
        return;
      }

      if (previewMode) {
        setAnswers((prev) => ({ ...prev, phoneVerified: true }));
        setStepIndex((index) => index + 1);
        return;
      }

      setSubmitting(true);
      setPhoneCodeError('');
      try {
        await verifyPhoneCode(answers.phone, answers.phoneCode);
        setAnswers((prev) => ({ ...prev, phoneVerified: true }));
        await refreshUser();
        setStepIndex((index) => index + 1);
      } catch (error) {
        setPhoneCodeError(
          error instanceof Error ? error.message : 'Could not verify code'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (stepIndex === ONBOARDING_STEPS.length - 1) {
      await finish();
      return;
    }

    setStepIndex((index) => index + 1);
  };

  const handleResend = async () => {
    if (resendSeconds > 0 || resending) return;
    setPhoneCodeError('');
    setResending(true);
    try {
      await startPhoneVerification(answers.phone);
    } catch (error) {
      setPhoneCodeError(
        error instanceof Error ? error.message : 'Could not resend code'
      );
    } finally {
      setResending(false);
    }
  };

  const finish = async () => {
    if (previewMode) {
      setSubmitError('Preview mode — submit disabled.');
      return;
    }

    if (!user?.id) {
      navigate('/', { replace: true });
      return;
    }

    if (!answers.phoneVerified && !user.phoneVerifiedAt) {
      setSubmitError('Verify your phone number before finishing.');
      return;
    }

    setSubmitting(true);
    try {
      await submitSlimSurvey(answers);
      await refreshUser();
      navigate('/feed', { replace: true });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Something went wrong');
      setSubmitting(false);
    }
  };

  if (!previewMode && (loading || !user)) {
    return <div className="pp-onboarding" />;
  }

  return (
    <OnboardingShell
      progress={progress}
      title={step.title}
      subtitle={step.subtitle}
      canGoBack={stepIndex > 0}
      canContinue={canContinue && !submitting}
      onBack={goBack}
      onNext={() => {
        void goNext();
      }}
    >
      {step.kind === 'birthday' ? (
        <BirthdayStep
          value={answers.age}
          onChange={(age) => setAnswers((prev) => ({ ...prev, age }))}
        />
      ) : null}

      {step.kind === 'agePreferences' ? (
        <RangeStep
          value={answers.agePreferences}
          onChange={(agePreferences) => setAnswers((prev) => ({ ...prev, agePreferences }))}
          minBound={18}
          maxBound={60}
          minLabel="Minimum age"
          maxLabel="Maximum age"
        />
      ) : null}

      {step.kind === 'gender' ? (
        <GenderStep
          value={answers.gender}
          onChange={(gender) => setAnswers((prev) => ({ ...prev, gender }))}
        />
      ) : null}

      {step.kind === 'genderPreferences' ? (
        <GenderPrefsStep
          value={answers.genderPreferences}
          onChange={(genderPreferences) =>
            setAnswers((prev) => ({ ...prev, genderPreferences }))
          }
        />
      ) : null}

      {step.kind === 'city' ? (
        <CityStep
          value={answers.city}
          onChange={(city) => setAnswers((prev) => ({ ...prev, city }))}
        />
      ) : null}

      {step.kind === 'budget' ? (
        <RangeStep
          value={answers.budget}
          onChange={(budget) => setAnswers((prev) => ({ ...prev, budget }))}
          minBound={0}
          maxBound={10000}
          minLabel="Minimum rent"
          maxLabel="Maximum rent"
          suffix="$"
        />
      ) : null}

      {step.kind === 'username' ? (
        <UsernameStep
          value={answers.username}
          error={usernameError}
          onChange={(username) => {
            setUsernameError('');
            setAnswers((prev) => ({ ...prev, username }));
          }}
        />
      ) : null}

      {step.kind === 'phone' ? (
        <PhoneStep
          value={answers.phone}
          error={phoneError}
          onChange={(phone) => {
            setPhoneError('');
            setAnswers((prev) => ({
              ...prev,
              phone,
              phoneVerified: false,
              phoneCode: '',
            }));
          }}
        />
      ) : null}

      {step.kind === 'phoneVerify' ? (
        <PhoneVerifyStep
          phone={answers.phone}
          value={answers.phoneCode}
          error={phoneCodeError}
          resendSeconds={resendSeconds}
          resending={resending}
          onChange={(phoneCode) => {
            setPhoneCodeError('');
            setAnswers((prev) => ({ ...prev, phoneCode, phoneVerified: false }));
          }}
          onResend={() => {
            void handleResend();
          }}
        />
      ) : null}

      {submitError ? (
        <p className="pp-onboarding-step__error" role="alert">
          {submitError}
        </p>
      ) : null}
    </OnboardingShell>
  );
}

export default Onboarding;
