import React, { useEffect, useMemo, useState } from 'react';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import PrivacyTipOutlinedIcon from '@mui/icons-material/PrivacyTipOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { useAuth } from '../../../context/AuthContext';
import { apiFetch, ApiError } from '../../../api/client';
import {
  FALLBACK_PROMPT_CATALOG,
  REQUIRED_SIGNUP_PROMPT_ID,
  buildPromptAnswersPayload,
  fetchPromptCatalog,
  type PromptCatalogEntry,
} from '../../../api/prompts';
import { ROUTES, appNavigate } from '../../../navigation';
import type { FeedPrompt, FeedUser } from '../../../types/feed';
import './ProfileSettingsSheet.css';

export type ProfileSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
  user: FeedUser | null;
  onUserUpdated?: (user: FeedUser) => void;
};

type Panel =
  | 'menu'
  | 'email'
  | 'verify'
  | 'password'
  | 'profile'
  | 'prompts'
  | 'socials'
  | 'notifications'
  | 'privacy';

const PANEL_TITLES: Record<Panel, string> = {
  menu: 'Settings and activity',
  email: 'Change email',
  verify: 'Verify identity',
  password: 'Change password',
  profile: 'Edit bio & details',
  prompts: 'Fun questions',
  socials: 'Social links',
  notifications: 'Notifications',
  privacy: 'Privacy & safety',
};

type SocialNetwork = 'instagram' | 'twitter' | 'tiktok';

function normalizeSocialInput(value: string, network: SocialNetwork): string {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const handle = raw.replace(/^@/, '');
  if (network === 'instagram') return `https://instagram.com/${handle}`;
  if (network === 'twitter') return `https://x.com/${handle}`;
  return `https://tiktok.com/@${handle}`;
}

function socialSublabel(user: FeedUser | null): string {
  const linked = (['instagram', 'twitter', 'tiktok'] as const).filter((key) =>
    Boolean(String(user?.[key] || '').trim())
  );
  if (!linked.length) return 'Instagram, X, and TikTok';
  return `${linked.length} linked`;
}

function isIdentityIncomplete(user: FeedUser | null): boolean {
  if (!user) return true;
  return !(
    user.identityVerified ||
    user.isVerified ||
    user.facialVerification === true ||
    user.facialVerification === 'complete'
  );
}

function apiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message || fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function answersFromUserPrompts(
  catalog: PromptCatalogEntry[],
  prompts: FeedPrompt[] | undefined
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const entry of catalog) {
    next[entry.id] = '';
  }
  if (!Array.isArray(prompts)) return next;
  for (const item of prompts) {
    if (!item) continue;
    const byId =
      typeof item.id === 'string'
        ? catalog.find((entry) => entry.id === item.id)
        : undefined;
    const byPrompt = catalog.find((entry) => entry.prompt === item.prompt);
    const match = byId || byPrompt;
    if (!match) continue;
    next[match.id] = String(item.answer || '');
  }
  return next;
}

function promptsSublabel(user: FeedUser | null): string {
  const count = Array.isArray(user?.prompts)
    ? user.prompts.filter((p) => String(p?.answer || '').trim()).length
    : 0;
  if (!count) return 'Answer prepicked funny prompts';
  return `${count} answered`;
}

function displaySocialValue(value: unknown): string {
  return String(value || '');
}

type RowProps = {
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  alert?: boolean;
  onClick: () => void;
  showChevron?: boolean;
  danger?: boolean;
  signOut?: boolean;
};

function SettingsRow({
  label,
  sublabel,
  icon,
  alert,
  onClick,
  showChevron = true,
  danger = false,
  signOut = false,
}: RowProps) {
  return (
    <button
      type="button"
      className={`pp-profile-settings__row${
        danger ? ' pp-profile-settings__row--danger' : ''
      }${signOut ? ' pp-profile-settings__row--signout' : ''}`}
      onClick={onClick}
    >
      <span className="pp-profile-settings__row-leading">
        {icon ? (
          <span className="pp-profile-settings__row-icon">{icon}</span>
        ) : null}
        <span className="pp-profile-settings__row-copy">
          <span className="pp-profile-settings__row-label">
            {alert ? (
              <ErrorOutlineRoundedIcon
                className="pp-profile-settings__alert"
                fontSize="small"
                aria-label="Action needed"
              />
            ) : null}
            {label}
          </span>
          {sublabel ? (
            <span className="pp-profile-settings__row-sublabel">{sublabel}</span>
          ) : null}
        </span>
      </span>
      {showChevron ? (
        <ChevronRightRoundedIcon
          className="pp-profile-settings__chevron"
          fontSize="small"
          aria-hidden
        />
      ) : null}
    </button>
  );
}

function ProfileSettingsSheet({
  open,
  onClose,
  user,
  onUserUpdated,
}: ProfileSettingsSheetProps) {
  const { clearUser } = useAuth();
  const [panel, setPanel] = useState<Panel>('menu');
  const [email, setEmail] = useState(String(user?.email || ''));
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bio, setBio] = useState(String(user?.bio || ''));
  const [promptCatalog, setPromptCatalog] = useState<PromptCatalogEntry[]>(
    FALLBACK_PROMPT_CATALOG
  );
  const [promptAnswers, setPromptAnswers] = useState<Record<string, string>>({});
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [instagram, setInstagram] = useState(displaySocialValue(user?.instagram));
  const [twitter, setTwitter] = useState(displaySocialValue(user?.twitter));
  const [tiktok, setTiktok] = useState(displaySocialValue(user?.tiktok));
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const identityIncomplete = useMemo(
    () => isIdentityIncomplete(user),
    [user]
  );

  useEffect(() => {
    if (!open || panel !== 'prompts') return undefined;
    let cancelled = false;
    (async () => {
      setCatalogLoading(true);
      const catalog = await fetchPromptCatalog();
      if (cancelled) return;
      setPromptCatalog(catalog.prompts);
      setPromptAnswers(answersFromUserPrompts(catalog.prompts, user?.prompts));
      setCatalogLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, panel, user?.prompts]);

  if (!open) return null;

  const resetTransient = () => {
    setStatus(null);
    setBusy(false);
    setPassword('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setDeleteConfirm(false);
  };

  const handleClose = () => {
    setPanel('menu');
    resetTransient();
    onClose();
  };

  const handleBack = () => {
    if (panel === 'menu') {
      handleClose();
      return;
    }
    resetTransient();
    setPanel('menu');
  };

  const openPanel = (next: Panel) => {
    resetTransient();
    if (next === 'email') setEmail(String(user?.email || ''));
    if (next === 'profile') setBio(String(user?.bio || ''));
    if (next === 'prompts') {
      setPromptAnswers(answersFromUserPrompts(promptCatalog, user?.prompts));
    }
    if (next === 'socials') {
      setInstagram(displaySocialValue(user?.instagram));
      setTwitter(displaySocialValue(user?.twitter));
      setTiktok(displaySocialValue(user?.tiktok));
    }
    setPanel(next);
  };

  async function signOut() {
    try {
      await apiFetch('/auth/logout', { method: 'DELETE' });
    } catch {
      // Still clear local session.
    }
    clearUser();
    appNavigate(ROUTES.SIGN_IN);
  }

  async function submitChangeEmail(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch('/auth/changeEmail', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Could not change email.');
      }
      setStatus({
        type: 'success',
        message: data.message || 'Check your inbox to confirm the new email.',
      });
      if (user) onUserUpdated?.({ ...user, email: email.trim() });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(
          err,
          'Email change isn’t available yet (KAN-63).'
        ),
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitChangePassword(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch('/auth/changePassword', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Could not change password.'
        );
      }
      setStatus({
        type: 'success',
        message: data.message || 'Password updated.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(
          err,
          'Password change isn’t available yet (KAN-61).'
        ),
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitBio(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch('/auth/survey', {
        method: 'POST',
        body: JSON.stringify({ bio: bio.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Could not save profile.');
      }
      setStatus({ type: 'success', message: 'Profile updated.' });
      if (user) onUserUpdated?.({ ...user, bio: bio.trim() });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not save profile details.'),
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitPrompts(event: React.FormEvent) {
    event.preventDefault();
    const prompts = buildPromptAnswersPayload(promptCatalog, promptAnswers);
    const requiredId =
      promptCatalog.find((entry) => entry.required)?.id || REQUIRED_SIGNUP_PROMPT_ID;
    if (!prompts.some((entry) => entry.id === requiredId)) {
      setStatus({
        type: 'error',
        message: 'Keep an answer for the required fun question.',
      });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch('/auth/survey', {
        method: 'POST',
        body: JSON.stringify({ prompts }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Could not save prompts.');
      }
      setStatus({ type: 'success', message: 'Fun questions updated.' });
      if (user) onUserUpdated?.({ ...user, prompts });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(
          err,
          'Fun questions need the prompt catalog API (KAN-66).'
        ),
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitSocials(event: React.FormEvent) {
    event.preventDefault();
    const next = {
      instagram: normalizeSocialInput(instagram, 'instagram'),
      twitter: normalizeSocialInput(twitter, 'twitter'),
      tiktok: normalizeSocialInput(tiktok, 'tiktok'),
    };
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch('/auth/survey', {
        method: 'POST',
        body: JSON.stringify(next),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Could not save social links.');
      }
      setInstagram(next.instagram);
      setTwitter(next.twitter);
      setTiktok(next.tiktok);
      setStatus({ type: 'success', message: 'Social links updated.' });
      if (user) onUserUpdated?.({ ...user, ...next });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(
          err,
          'Social links need the profile socials API (KAN-65).'
        ),
      });
    } finally {
      setBusy(false);
    }
  }

  async function submitDeleteAccount() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch('/auth/deleteAccount', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Could not delete account.'
        );
      }
      await signOut();
    } catch (err) {
      setBusy(false);
      setDeleteConfirm(false);
      setStatus({
        type: 'error',
        message: apiErrorMessage(
          err,
          'Delete account isn’t available yet (KAN-61).'
        ),
      });
    }
  }

  return (
    <div className="pp-profile-settings" role="presentation">
      <button
        type="button"
        className="pp-profile-settings__backdrop"
        aria-label="Close settings"
        onClick={handleClose}
      />
      <div
        className="pp-profile-settings__sheet"
        role="dialog"
        aria-modal="true"
        aria-label={PANEL_TITLES[panel]}
      >
        <header className="pp-profile-settings__header">
          <button
            type="button"
            className="pp-profile-settings__back"
            aria-label={panel === 'menu' ? 'Close settings' : 'Back'}
            onClick={handleBack}
          >
            <ArrowBackIosNewRoundedIcon fontSize="small" />
          </button>
          <h2>{PANEL_TITLES[panel]}</h2>
          <span className="pp-profile-settings__header-spacer" aria-hidden />
        </header>

        {panel === 'menu' ? (
          <div className="pp-profile-settings__scroll">
            <section className="pp-profile-settings__section">
              <h3 className="pp-profile-settings__section-title">Your account</h3>
              <div className="pp-profile-settings__section-list">
                <SettingsRow
                  label="Change email"
                  sublabel={
                    user?.email
                      ? `Password, email, and account info · ${String(user.email)}`
                      : 'Password, email, and account info'
                  }
                  icon={<EmailOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('email')}
                />
                <SettingsRow
                  label="Complete your profile"
                  sublabel="Verify your identity with Face ID"
                  icon={<VerifiedUserOutlinedIcon fontSize="small" />}
                  alert={identityIncomplete}
                  onClick={() => openPanel('verify')}
                />
                <SettingsRow
                  label="Change password"
                  icon={<LockOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('password')}
                />
                <SettingsRow
                  label="Edit bio & details"
                  icon={<PhotoCameraOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('profile')}
                />
                <SettingsRow
                  label="Fun questions"
                  sublabel={promptsSublabel(user)}
                  icon={<ChatBubbleOutlineRoundedIcon fontSize="small" />}
                  onClick={() => openPanel('prompts')}
                />
                <SettingsRow
                  label="Social links"
                  sublabel={socialSublabel(user)}
                  icon={<LinkOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('socials')}
                />
              </div>
            </section>

            <section className="pp-profile-settings__section">
              <h3 className="pp-profile-settings__section-title">
                How you use PadPal
              </h3>
              <div className="pp-profile-settings__section-list">
                <SettingsRow
                  label="Notifications"
                  icon={<NotificationsNoneOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('notifications')}
                />
                <SettingsRow
                  label="Privacy & safety"
                  icon={<PrivacyTipOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('privacy')}
                />
              </div>
            </section>

            <section className="pp-profile-settings__section">
              <h3 className="pp-profile-settings__section-title">
                Account actions
              </h3>
              <div className="pp-profile-settings__section-list">
                <SettingsRow
                  label="Delete account"
                  icon={<DeleteOutlineRoundedIcon fontSize="small" />}
                  danger
                  showChevron={false}
                  onClick={() => {
                    setStatus(null);
                    setDeleteConfirm(true);
                  }}
                />
              </div>
            </section>

            <div className="pp-profile-settings__signout">
              <SettingsRow
                label="Sign out"
                signOut
                showChevron={false}
                onClick={signOut}
              />
            </div>

            {deleteConfirm ? (
              <div className="pp-profile-settings__confirm">
                <p>Delete your account permanently? This can’t be undone.</p>
                <div className="pp-profile-settings__confirm-actions">
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(false)}
                    disabled={busy}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="pp-profile-settings__confirm-danger"
                    onClick={submitDeleteAccount}
                    disabled={busy}
                  >
                    {busy ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            ) : null}

            {status && panel === 'menu' ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
          </div>
        ) : null}

        {panel === 'email' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitChangeEmail}>
            <p className="pp-profile-settings__hint">
              We’ll send a confirmation link to your new address before it goes
              live.
            </p>
            <label className="pp-profile-settings__field">
              <span>New email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="pp-profile-settings__field">
              <span>Current password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <button
              type="submit"
              className="pp-profile-settings__submit"
              disabled={busy}
            >
              {busy ? 'Saving…' : 'Update email'}
            </button>
          </form>
        ) : null}

        {panel === 'verify' ? (
          <div className="pp-profile-settings__panel">
            <p className="pp-profile-settings__hint">
              Face ID verification keeps PadPal safer for everyone. Take a live
              selfie and upload a photo ID when prompted.
            </p>
            {identityIncomplete ? (
              <div className="pp-profile-settings__banner">
                <ErrorOutlineRoundedIcon className="pp-profile-settings__alert" />
                <span>Your identity still needs verification.</span>
              </div>
            ) : (
              <div className="pp-profile-settings__banner pp-profile-settings__banner--ok">
                Identity verified.
              </div>
            )}
            <button
              type="button"
              className="pp-profile-settings__submit"
              onClick={() => appNavigate(ROUTES.SURVEY)}
            >
              Start Face ID verification
            </button>
          </div>
        ) : null}

        {panel === 'profile' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitBio}>
            <p className="pp-profile-settings__hint">
              Update the bio others see on your card. More preference editors
              will land with KAN-61.
            </p>
            <label className="pp-profile-settings__field">
              <span>Bio</span>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={5}
              />
            </label>
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <button
              type="submit"
              className="pp-profile-settings__submit"
              disabled={busy}
            >
              {busy ? 'Saving…' : 'Save bio'}
            </button>
          </form>
        ) : null}

        {panel === 'prompts' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitPrompts}>
            <p className="pp-profile-settings__hint">
              Answer prepicked funny questions for your feed card. The required
              signup prompt must stay answered; leave others blank to hide them.
            </p>
            {catalogLoading ? (
              <p className="pp-profile-settings__hint">Loading catalog…</p>
            ) : null}
            {promptCatalog.map((entry) => (
              <label key={entry.id} className="pp-profile-settings__field">
                <span>
                  {entry.emoji ? `${entry.emoji} ` : ''}
                  {entry.prompt}
                  {entry.required ? ' (required)' : ''}
                </span>
                <textarea
                  value={promptAnswers[entry.id] || ''}
                  rows={3}
                  maxLength={280}
                  placeholder="Your answer"
                  onChange={(e) =>
                    setPromptAnswers((prev) => ({
                      ...prev,
                      [entry.id]: e.target.value,
                    }))
                  }
                  required={entry.required}
                />
              </label>
            ))}
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <button
              type="submit"
              className="pp-profile-settings__submit"
              disabled={busy || catalogLoading}
            >
              {busy ? 'Saving…' : 'Save answers'}
            </button>
          </form>
        ) : null}

        {panel === 'socials' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitSocials}>
            <p className="pp-profile-settings__hint">
              Link Instagram, X, or TikTok so icons show on your feed card and
              profile. Leave a field blank to clear it.
            </p>
            <label className="pp-profile-settings__field">
              <span>Instagram</span>
              <input
                type="text"
                value={instagram}
                placeholder="@handle or URL"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setInstagram(e.target.value)}
              />
            </label>
            <label className="pp-profile-settings__field">
              <span>X (Twitter)</span>
              <input
                type="text"
                value={twitter}
                placeholder="@handle or URL"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setTwitter(e.target.value)}
              />
            </label>
            <label className="pp-profile-settings__field">
              <span>TikTok</span>
              <input
                type="text"
                value={tiktok}
                placeholder="@handle or URL"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setTiktok(e.target.value)}
              />
            </label>
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <button
              type="submit"
              className="pp-profile-settings__submit"
              disabled={busy}
            >
              {busy ? 'Saving…' : 'Save social links'}
            </button>
          </form>
        ) : null}

        {panel === 'password' ? (
          <form
            className="pp-profile-settings__panel"
            onSubmit={submitChangePassword}
          >
            <label className="pp-profile-settings__field">
              <span>Current password</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </label>
            <label className="pp-profile-settings__field">
              <span>New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </label>
            <label className="pp-profile-settings__field">
              <span>Confirm new password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </label>
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <button
              type="submit"
              className="pp-profile-settings__submit"
              disabled={busy}
            >
              {busy ? 'Saving…' : 'Update password'}
            </button>
          </form>
        ) : null}

        {panel === 'notifications' ? (
          <div className="pp-profile-settings__panel">
            <p className="pp-profile-settings__hint">
              Choose when PadPal pings you about matches and messages. Hooks up
              once push (KAN-47) and account settings APIs are live.
            </p>
          </div>
        ) : null}

        {panel === 'privacy' ? (
          <div className="pp-profile-settings__panel">
            <p className="pp-profile-settings__hint">
              Control who can find you and how your photos are used. Privacy
              toggles land with the account settings API (KAN-61).
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ProfileSettingsSheet;
