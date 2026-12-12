/**
 * @fileoverview Slim onboarding flow at `/survey`: one question per step, phone verification,
 * photos and fun prompts, then submit and go to the feed.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FALLBACK_PROMPT_CATALOG,
  MIN_PROMPT_ANSWERS,
  countAnsweredPrompts,
  fetchPromptCatalog,
  type PromptCatalogEntry,
} from '../../api/prompts';
import { useAuth } from '../../context/AuthContext';
import OnboardingShell, {
  type OnboardingStepDirection,
} from './OnboardingShell';
import {
  DEFAULT_AGE_PREFS,
  DEFAULT_BUDGET,
  MAX_ONBOARDING_PHOTOS,
  MIN_ONBOARDING_PHOTOS,
  ONBOARDING_STEPS,
  ageFromBirthday,
  isValidPhoneCode,
  isValidUsername,
} from './steps';
import BirthdayStep from './steps/BirthdayStep';
import CityStep from './steps/CityStep';
import { isFutureMoveInDate } from './steps/datePillHelpers';
import GenderPrefsStep from './steps/GenderPrefsStep';
import GenderStep from './steps/GenderStep';
import MoveInStep from './steps/MoveInStep';
import PhoneVerifyStep from './steps/PhoneVerifyStep';
import PhotosStep from './steps/PhotosStep';
import PromptStep from './steps/PromptStep';
import RangeStep from './steps/RangeStep';
import UsernameStep from './steps/UsernameStep';
import { markFeedIntroPending } from '../feed/components/feedIntroStorage';
import { consumeSignupOtpHandoff } from '../signIn/signupOtpHandoff';
import {
  checkUsernameAvailable,
  sendPhoneCode,
  submitSlimSurvey,
  verifyPhoneCode,
} from './submit';
import type { OnboardingAnswers } from './types';
import { useSignupPrefill } from './useSignupPrefill';

const INITIAL_ANSWERS: OnboardingAnswers = {
  age: null,
  agePreferences: { ...DEFAULT_AGE_PREFS },
  city: [],
  neighborhoodId: '',
  budget: { ...DEFAULT_BUDGET },
  expectedMoveOut: null,
  moveInFlexibilityMonths: 1,
  gender: '',
  genderPreferences: [],
  username: '',
  phone: '',
  phoneCode: '',
  phoneVerified: false,
  verifiedPhone: '',
  photoUrls: [],
  funPromptAnswers: {},
};

const RESEND_COOLDOWN_SEC = 30;

/**
 * Slim onboarding (KAN-11), which replaced the old 16-step survey for new signups.
 * Route stays `/survey` so existing post-register redirects keep working.
 * Dev-only: `/survey?preview=1` skips auth so mockups can be visually QA'd.
 * @returns The onboarding screen.
 */
function Onboarding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const previewMode =
    process.env.NODE_ENV === 'development' && searchParams.get('preview') === '1';
  const previewStepId = previewMode ? searchParams.get('step') : null;
  const { user, loading, refreshUser } = useAuth();
  const [stepIndex, setStepIndex] = useState(() => {
    if (!previewStepId) return 0;
    const index = ONBOARDING_STEPS.findIndex((entry) => entry.id === previewStepId);
    return index >= 0 ? index : 0;
  });
  const [stepDirection, setStepDirection] =
    useState<OnboardingStepDirection>('forward');
  const [answers, setAnswers] = useState<OnboardingAnswers>(INITIAL_ANSWERS);
  useSignupPrefill(!previewMode && Boolean(user), setAnswers);
  const [usernameError, setUsernameError] = useState('');
  const [phoneCodeError, setPhoneCodeError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [otpKickoffDone, setOtpKickoffDone] = useState(previewMode);
  const [promptCatalog, setPromptCatalog] = useState<PromptCatalogEntry[]>(
    FALLBACK_PROMPT_CATALOG
  );
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [photosError, setPhotosError] = useState('');

  // Apple/Google sign-ups have no phone number to verify.
  const skipPhoneVerify = Boolean(user && !user.phone);
  const steps = useMemo(
    () =>
      skipPhoneVerify
        ? ONBOARDING_STEPS.filter((entry) => entry.kind !== 'phoneVerify')
        : ONBOARDING_STEPS,
    [skipPhoneVerify]
  );
  const step = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;

  useEffect(() => {
    if (previewMode) return;
    if (!loading && !user) {
      navigate('/', { replace: true });
    }
  }, [loading, user, navigate, previewMode]);

  useEffect(() => {
    if (previewMode) return;

    const handoff = consumeSignupOtpHandoff();
    if (handoff) {
      const phone = String(handoff.phone || '').replace(/\D/g, '');
      setAnswers((prev) => ({
        ...prev,
        phone: phone || prev.phone,
      }));
      if (handoff.otpPreSent) {
        setResendSeconds(RESEND_COOLDOWN_SEC);
      }
      if (handoff.otpSendError) {
        setPhoneCodeError(handoff.otpSendError);
      }
      setOtpKickoffDone(true);
    }
  }, [previewMode]);

  useEffect(() => {
    if (user?.phone && !answers.phone) {
      const phone = String(user.phone).replace(/\D/g, '');
      const verified = Boolean(user.phoneVerifiedAt);
      setAnswers((prev) => ({
        ...prev,
        phone,
        phoneVerified: verified,
        verifiedPhone: verified ? phone : '',
      }));
      if (verified) {
        setStepIndex((index) => {
          const verifyIndex = ONBOARDING_STEPS.findIndex(
            (entry) => entry.kind === 'phoneVerify'
          );
          return verifyIndex === 0 ? 1 : index;
        });
        setOtpKickoffDone(true);
      }
    }
  }, [user, answers.phone]);

  useEffect(() => {
    if (previewMode || otpKickoffDone || !answers.phone) return;
    if (answers.phoneVerified || user?.phoneVerifiedAt) {
      setOtpKickoffDone(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await sendPhoneCode(answers.phone);
        if (!cancelled) setResendSeconds(RESEND_COOLDOWN_SEC);
      } catch (error) {
        if (!cancelled) {
          setPhoneCodeError(
            error instanceof Error ? error.message : 'Could not send verification code'
          );
        }
      } finally {
        if (!cancelled) setOtpKickoffDone(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    answers.phone,
    answers.phoneVerified,
    otpKickoffDone,
    previewMode,
    user?.phoneVerifiedAt,
  ]);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCatalogLoading(true);
      const catalog = await fetchPromptCatalog();
      if (cancelled) return;
      const prompts = catalog.prompts.length
        ? catalog.prompts
        : FALLBACK_PROMPT_CATALOG;
      setPromptCatalog(prompts);
      setAnswers((prev) => {
        const validIds = new Set(prompts.map((entry) => entry.id));
        const nextAnswers: Record<string, string> = {};
        for (const [id, answer] of Object.entries(prev.funPromptAnswers)) {
          if (validIds.has(id) && String(answer || '').trim()) {
            nextAnswers[id] = answer;
          }
        }
        return { ...prev, funPromptAnswers: nextAnswers };
      });
      setCatalogLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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
        return Boolean(answers.neighborhoodId);
      case 'budget':
        return (
          answers.budget.min >= 0 &&
          answers.budget.max <= 10000 &&
          answers.budget.min <= answers.budget.max
        );
      case 'moveIn':
        return (
          Boolean(answers.expectedMoveOut) &&
          isFutureMoveInDate(answers.expectedMoveOut as Date) &&
          answers.moveInFlexibilityMonths >= 0 &&
          answers.moveInFlexibilityMonths <= 12
        );
      case 'photos':
        return (
          answers.photoUrls.length >= MIN_ONBOARDING_PHOTOS &&
          answers.photoUrls.length <= MAX_ONBOARDING_PHOTOS
        );
      case 'username':
        return isValidUsername(answers.username);
      case 'phoneVerify':
        return isValidPhoneCode(answers.phoneCode) || answers.phoneVerified;
      case 'funPrompt':
        return countAnsweredPrompts(answers.funPromptAnswers) >= MIN_PROMPT_ANSWERS;
      default:
        return false;
    }
  }, [answers, step.kind]);

  /**
   * Goes to the previous step.
   */
  const goBack = () => {
    if (stepIndex === 0) return;
    setSubmitError('');
    setPhoneCodeError('');
    setStepDirection('back');
    setStepIndex((index) => index - 1);
  };

  /**
   * Sends the phone code (skipped in preview) and starts the resend cooldown.
   * @param phone - 10-digit phone.
   * @returns Resolves once sent.
   */
  const startPhoneVerification = async (phone: string) => {
    if (!previewMode) await sendPhoneCode(phone);
    setResendSeconds(RESEND_COOLDOWN_SEC);
  };

  /**
   * Validates the current step (username availability, phone code) and advances, or finishes on the last step.
   * @returns Resolves when done.
   */
  const goNext = async () => {
    if (!canContinue || submitting) return;
    setSubmitError('');
    setStepDirection('forward');

    if (step.kind === 'username') {
      setUsernameError('');
      setSubmitting(true);
      try {
        const available = await checkUsernameAvailable(answers.username);
        if (!available) {
          setUsernameError('That username is taken. Try another.');
          return;
        }
      } catch (error) {
        setUsernameError(
          error instanceof Error ? error.message : 'Could not verify username'
        );
        return;
      } finally {
        setSubmitting(false);
      }
    }

    if (step.kind === 'phoneVerify') {
      if (answers.phoneVerified && answers.verifiedPhone === answers.phone) {
        setStepIndex((index) => index + 1);
        return;
      }

      if (previewMode) {
        setAnswers((prev) => ({
          ...prev,
          phoneVerified: true,
          verifiedPhone: answers.phone,
        }));
        setStepIndex((index) => index + 1);
        return;
      }

      setSubmitting(true);
      setPhoneCodeError('');
      try {
        await verifyPhoneCode(answers.phone, answers.phoneCode);
        setAnswers((prev) => ({
          ...prev,
          phoneVerified: true,
          verifiedPhone: answers.phone,
        }));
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

    if (stepIndex === steps.length - 1) {
      await finish();
      return;
    }

    setStepIndex((index) => index + 1);
  };

  /**
   * Resends the phone code once the cooldown has passed.
   * @returns Resolves when done.
   */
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

  /**
   * Checks phone, prompts and photos, submits the answers and opens the feed.
   * @returns Resolves when done.
   */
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

    if (countAnsweredPrompts(answers.funPromptAnswers) < MIN_PROMPT_ANSWERS) {
      setSubmitError('Answer at least one fun question before finishing.');
      return;
    }

    if (answers.photoUrls.length < MIN_ONBOARDING_PHOTOS) {
      setSubmitError(`Add at least ${MIN_ONBOARDING_PHOTOS} photo before finishing.`);
      return;
    }

    setSubmitting(true);
    try {
      await submitSlimSurvey(answers, promptCatalog);
      await refreshUser();
      markFeedIntroPending(String(user.id));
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
      stepKey={step.id}
      stepDirection={stepDirection}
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
          neighborhoodId={answers.neighborhoodId}
          onChange={(neighborhood) =>
            setAnswers((prev) => ({
              ...prev,
              neighborhoodId: neighborhood?.id || '',
              city: neighborhood ? [neighborhood.city] : [],
            }))
          }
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

      {step.kind === 'moveIn' ? (
        <MoveInStep
          value={answers.expectedMoveOut}
          flexibilityMonths={answers.moveInFlexibilityMonths}
          onChange={(expectedMoveOut) =>
            setAnswers((prev) => ({ ...prev, expectedMoveOut }))
          }
          onFlexibilityChange={(moveInFlexibilityMonths) =>
            setAnswers((prev) => ({ ...prev, moveInFlexibilityMonths }))
          }
        />
      ) : null}

      {step.kind === 'photos' ? (
        <PhotosStep
          value={answers.photoUrls}
          error={photosError}
          onChange={(photoUrls) => {
            setPhotosError('');
            setAnswers((prev) => ({ ...prev, photoUrls }));
          }}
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

      {step.kind === 'phoneVerify' ? (
        <PhoneVerifyStep
          phone={answers.phone}
          value={answers.phoneCode}
          error={phoneCodeError}
          resendSeconds={resendSeconds}
          resending={resending}
          onChange={(phoneCode) => {
            setPhoneCodeError('');
            setAnswers((prev) => ({
              ...prev,
              phoneCode,
              phoneVerified: false,
              verifiedPhone: '',
            }));
          }}
          onResend={() => {
            void handleResend();
          }}
        />
      ) : null}

      {step.kind === 'funPrompt' ? (
        <PromptStep
          catalog={promptCatalog}
          answers={answers.funPromptAnswers}
          loading={catalogLoading}
          onChange={(funPromptAnswers) =>
            setAnswers((prev) => ({ ...prev, funPromptAnswers }))
          }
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
