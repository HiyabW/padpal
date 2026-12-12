/**
 * @fileoverview Web Sign in with Apple / Google: gets a provider ID token in a popup
 * and exchanges it with the API for a PadPal session (KAN-182).
 */
import { apiFetch } from '../../../api/client';

export type SsoProvider = 'apple' | 'google';

export type SsoConfig = Record<SsoProvider, { clientId: string } | null>;

export type SsoCredential = {
  idToken: string;
  nonce: string;
  name?: string;
};

export type SsoSignInResult = {
  id: string;
  gender?: string;
  isOnboarded?: boolean;
  created?: boolean;
};

/** Thrown when the person closes or cancels the provider popup. */
export class SsoCancelledError extends Error {}

const APPLE_SDK_URL =
  'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
export const SSO_CALLBACK_PATH = '/sso-callback.html';
export const SSO_CALLBACK_MESSAGE = 'padpal:sso-callback';

type AppleSignInResponse = {
  authorization?: { id_token?: string };
  user?: { name?: { firstName?: string; lastName?: string } };
};

type AppleIdAuth = {
  init: (config: Record<string, unknown>) => void;
  signIn: () => Promise<AppleSignInResponse>;
};

declare global {
  interface Window {
    AppleID?: { auth: AppleIdAuth };
  }
}

/**
 * Loads which providers the API has client IDs for.
 * @returns Client IDs per provider, or null for providers that are not set up.
 */
export async function fetchSsoConfig(): Promise<SsoConfig> {
  const response = await apiFetch('/auth/sso/config');
  if (!response.ok) return { apple: null, google: null };
  const data = (await response.json()) as Partial<SsoConfig>;
  return { apple: data.apple ?? null, google: data.google ?? null };
}

/**
 * Creates a random hex string for the token nonce and OAuth state.
 * @returns 32 hex characters.
 */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

let appleSdk: Promise<AppleIdAuth> | null = null;

/**
 * Loads Apple's Sign in with Apple JS SDK once.
 * @returns The `AppleID.auth` API.
 */
export function loadAppleSdk(): Promise<AppleIdAuth> {
  if (window.AppleID) return Promise.resolve(window.AppleID.auth);
  if (!appleSdk) {
    appleSdk = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = APPLE_SDK_URL;
      script.async = true;
      script.onload = () =>
        window.AppleID ? resolve(window.AppleID.auth) : reject(new Error('Apple sign-in unavailable'));
      script.onerror = () => {
        appleSdk = null;
        reject(new Error('Apple sign-in unavailable'));
      };
      document.head.appendChild(script);
    });
  }
  return appleSdk;
}

/**
 * Runs Sign in with Apple in a popup.
 * @param clientId - Apple Services ID.
 * @returns The ID token, its nonce and, on first sign-in only, the person's name.
 */
export async function getAppleCredential(clientId: string): Promise<SsoCredential> {
  const auth = await loadAppleSdk();
  const nonce = createNonce();
  auth.init({
    clientId,
    scope: 'name email',
    redirectURI: `${window.location.origin}/`,
    usePopup: true,
    nonce,
  });
  let response: AppleSignInResponse;
  try {
    response = await auth.signIn();
  } catch (error) {
    const code = (error as { error?: string })?.error;
    if (code === 'popup_closed_by_user' || code === 'user_cancelled_authorize') {
      throw new SsoCancelledError();
    }
    throw new Error('Apple sign-in failed');
  }
  const idToken = response.authorization?.id_token;
  if (!idToken) throw new Error('Apple sign-in failed');
  const name = [response.user?.name?.firstName, response.user?.name?.lastName]
    .filter(Boolean)
    .join(' ');
  return { idToken, nonce, ...(name ? { name } : {}) };
}

/**
 * Runs Google sign-in in a popup. Must run synchronously inside the click handler
 * so the popup isn't blocked; the ID token comes back in the callback page's URL fragment.
 * @param clientId - Google OAuth web client ID.
 * @returns The ID token and its nonce.
 */
export function getGoogleCredential(clientId: string): Promise<SsoCredential> {
  const nonce = createNonce();
  const state = createNonce();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${window.location.origin}${SSO_CALLBACK_PATH}`,
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: 'select_account',
    nonce,
    state,
  });
  const popup = window.open(
    `${GOOGLE_AUTHORIZE_URL}?${params}`,
    'padpal-google-sign-in',
    'width=500,height=640'
  );
  if (!popup) return Promise.reject(new Error('Allow pop-ups to continue with Google'));

  return new Promise((resolve, reject) => {
    /** Stops listening for the callback and the popup closing. */
    const finish = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedPoll);
    };
    /**
     * Handles the callback page's message carrying the ID token.
     * @param event - Message posted by sso-callback.html.
     */
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== SSO_CALLBACK_MESSAGE) return;
      finish();
      const result = new URLSearchParams(String(event.data.hash || '').replace(/^#/, ''));
      const idToken = result.get('id_token');
      if (result.get('state') !== state || !idToken) {
        reject(
          result.get('error') === 'access_denied'
            ? new SsoCancelledError()
            : new Error('Google sign-in failed')
        );
        return;
      }
      resolve({ idToken, nonce });
    };
    const closedPoll = window.setInterval(() => {
      if (popup.closed) {
        finish();
        reject(new SsoCancelledError());
      }
    }, 500);
    window.addEventListener('message', onMessage);
  });
}

/**
 * Exchanges a provider ID token for a PadPal session.
 * @param provider - Which provider issued the token.
 * @param credential - ID token, nonce and optional name.
 * @returns The signed-in account and whether it was just created.
 */
export async function signInWithSso(
  provider: SsoProvider,
  credential: SsoCredential
): Promise<SsoSignInResult> {
  const response = await apiFetch('/auth/sso', {
    method: 'POST',
    body: JSON.stringify({ provider, ...credential }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.id) {
    throw new Error(data?.error?.message || 'Sign in failed');
  }
  return data as SsoSignInResult;
}
