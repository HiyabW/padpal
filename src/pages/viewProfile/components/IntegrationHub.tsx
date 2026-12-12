/**
 * @fileoverview Integration hub settings: the app grid (with what's on the card) and the form
 * that connects or removes one app from a pasted public link.
 */

import { useEffect, useState } from 'react';
import './IntegrationHub.css';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import IntegrationIcon from '../../feed/components/UserCard/integrations/IntegrationIcon';
import {
  INTEGRATION_PROVIDERS,
  MAX_CARD_INTEGRATIONS,
  integrationProvider,
} from '../../feed/components/UserCard/integrations/integrationProviders';
import { integrationViews } from '../../feed/components/UserCard/integrations/integrationView';
import { connectIntegration, removeIntegration } from '../../../api/integrations';
import type { FeedUser, IntegrationProvider } from '../../../types/feed';
import { SettingsPrimaryButton } from './ProfileSettingsParts';
import { apiErrorMessage } from './profileSettingsModel';

type HubApp = Exclude<IntegrationProvider, 'pinterest'>;

/**
 * Apps on the user's card, in hub order.
 * @param user - Signed-in user.
 * @returns Connected provider ids (Pinterest included when a board is saved).
 */
export function connectedIntegrations(user: FeedUser | null): IntegrationProvider[] {
  const ids = new Set<IntegrationProvider>(
    (Array.isArray(user?.integrations) ? user?.integrations ?? [] : [])
      .map((entry) => entry?.provider)
      .filter((id): id is HubApp => Boolean(id && integrationProvider(id)))
  );
  if (user?.pinterestBoard?.url) ids.add('pinterest');
  return INTEGRATION_PROVIDERS.map((entry) => entry.id).filter((id) => ids.has(id));
}

/**
 * Menu sublabel for the Integration hub row.
 * @param user - Signed-in user.
 * @returns Connected app names, or a nudge.
 */
export function integrationHubSublabel(user: FeedUser | null): string {
  const names = connectedIntegrations(user).map((id) => integrationProvider(id)?.name);
  return names.length ? names.join(', ') : 'Show what you’re into on your card';
}

type HubGridProps = {
  user: FeedUser | null;
  providers: IntegrationProvider[];
  onPick: (provider: IntegrationProvider) => void;
};

/**
 * App grid. Connected apps carry a check; when the card is full the rest say so.
 * @param props - User, offered providers and the tile handler.
 * @returns The hub panel body.
 */
export function IntegrationHubGrid({ user, providers, onPick }: HubGridProps) {
  const connected = connectedIntegrations(user);
  const full = connected.length >= MAX_CARD_INTEGRATIONS;
  const apps = INTEGRATION_PROVIDERS.filter((entry) => providers.includes(entry.id));
  return (
    <div className="pp-profile-settings__panel pp-hub">
      <p className="pp-profile-settings__hint">
        Pick up to {MAX_CARD_INTEGRATIONS} apps that say something about you. They show at the
        bottom of your card, and every tile opens the app.
      </p>
      <p className="pp-hub__count" aria-live="polite">
        {connected.length} of {MAX_CARD_INTEGRATIONS} on your card
      </p>
      <div className="pp-hub__grid">
        {apps.map((app) => {
          const isOn = connected.includes(app.id);
          return (
            <button
              key={app.id}
              type="button"
              className={`pp-hub__app${isOn ? ' is-on' : ''}${full && !isOn ? ' is-muted' : ''}`}
              onClick={() => onPick(app.id)}
              aria-label={`${app.name}${isOn ? ', on your card' : ''}`}
            >
              <span className={`pp-hub__icon pp-hub__icon--${app.id}`}>
                <IntegrationIcon
                  provider={app.id}
                  color={app.id === 'letterboxd' ? undefined : '#fff'}
                />
                {isOn ? (
                  <span className="pp-hub__check" aria-hidden>
                    <CheckRoundedIcon />
                  </span>
                ) : null}
              </span>
              <span className="pp-hub__name">{app.name}</span>
            </button>
          );
        })}
      </div>
      {full ? (
        <p className="pp-hub__note">Your card is full. Remove one to add another.</p>
      ) : null}
    </div>
  );
}

type ConnectFormProps = {
  provider: HubApp;
  user: FeedUser | null;
  onUserUpdated?: (user: FeedUser) => void;
};

type Status = { type: 'success' | 'error'; message: string } | null;

/**
 * Connect form for one app: paste a link, preview what's saved, or remove it.
 * @param props - Provider, signed-in user and the saved-user callback.
 * @returns The form.
 */
export function IntegrationConnectForm({ provider, user, onUserUpdated }: ConnectFormProps) {
  const info = integrationProvider(provider);
  const saved = user?.integrations?.find((entry) => entry?.provider === provider) || null;
  const view = integrationViews(user).find((entry) => entry.provider === provider) || null;
  const [url, setUrl] = useState(saved?.url || '');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const connected = connectedIntegrations(user);
  const full = !saved && connected.length >= MAX_CARD_INTEGRATIONS;

  useEffect(() => {
    setUrl(saved?.url || '');
    setStatus(null);
  }, [provider, saved?.url]);

  if (!info) return null;

  /**
   * Saves the pasted link.
   * @param event - Form submit.
   */
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setStatus({ type: 'error', message: `Paste your ${info?.name} link.` });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const next = await connectIntegration(provider, trimmed);
      if (next && user) onUserUpdated?.({ ...user, ...next });
      setStatus({ type: 'success', message: `Saved. ${info?.name} is on your card.` });
    } catch (err) {
      setStatus({ type: 'error', message: apiErrorMessage(err, 'Could not read that link.') });
    } finally {
      setBusy(false);
    }
  }

  /**
   * Takes the app off the card.
   */
  async function remove() {
    setBusy(true);
    setStatus(null);
    try {
      const next = await removeIntegration(provider);
      if (user) {
        onUserUpdated?.({
          ...user,
          ...(next || {}),
          integrations: (next?.integrations ?? user.integrations ?? []).filter(
            (entry) => entry?.provider !== provider
          ),
        });
      }
      setUrl('');
      setStatus({ type: 'success', message: `Removed ${info?.name} from your card.` });
    } catch (err) {
      setStatus({ type: 'error', message: apiErrorMessage(err, 'Could not remove it.') });
    } finally {
      setBusy(false);
    }
  }

  const previewImages = view
    ? [view.imageUrl, ...view.items.map((item) => item.imageUrl)].filter(Boolean).slice(0, 4)
    : [];

  return (
    <form className="pp-profile-settings__panel" onSubmit={submit}>
      <div className="pp-hub__hero">
        <span className={`pp-hub__icon pp-hub__icon--${provider}`}>
          <IntegrationIcon provider={provider} color={provider === 'letterboxd' ? undefined : '#fff'} />
        </span>
        <p className="pp-profile-settings__hint">{info.hint}</p>
      </div>
      {full ? (
        <p className="pp-profile-settings__status pp-profile-settings__status--error">
          Your card already shows {MAX_CARD_INTEGRATIONS} apps. Remove one first.
        </p>
      ) : null}
      <label className="pp-profile-settings__field">
        <span>{info.name} link</span>
        <input
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={info.placeholder}
          value={url}
          disabled={full}
          onChange={(event) => setUrl(event.target.value)}
        />
      </label>
      {previewImages.length ? (
        <div
          className={`pp-profile-settings__pin-preview pp-hub__preview pp-hub__preview--${info.layout}`}
          aria-hidden
        >
          {previewImages.map((src) => (
            <img key={src} src={src} alt="" />
          ))}
        </div>
      ) : view?.items.length ? (
        <p className="pp-hub__saved">
          {view.items
            .slice(0, 3)
            .map((item) => item.title)
            .join(' · ')}
        </p>
      ) : null}
      {status ? (
        <p className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}>
          {status.message}
        </p>
      ) : null}
      <SettingsPrimaryButton busy={busy} disabled={full}>
        {saved ? 'Update' : `Add to my card`}
      </SettingsPrimaryButton>
      {saved ? (
        <button
          type="button"
          className="pp-profile-settings__pin-remove"
          onClick={() => void remove()}
          disabled={busy}
        >
          Remove from card
        </button>
      ) : null}
    </form>
  );
}
