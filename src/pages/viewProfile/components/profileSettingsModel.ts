/**
 * @fileoverview Panels, lifestyle and social provider definitions, and pure helpers
 * (menu sublabels, photo ordering, prompt answers, error text) for the profile settings sheet.
 */

import { ApiError } from '../../../api/client';
import type { PromptCatalogEntry } from '../../../api/prompts';
import {
  isValidInstagramHandle,
  isValidTikTokHandle,
  isValidTwitterHandle,
  normalizeInstagramHandleInput,
  normalizeTikTokHandleInput,
  normalizeTwitterHandleInput,
  type SocialHandleProvider,
} from '../../../api/socialHandle';
import { normalizeFeedImages } from '../../../utils/feedImages';
import type { FeedImageEntry, FeedPrompt, FeedUser } from '../../../types/feed';
import { pinterestBoardView } from '../../feed/components/UserCard/pinterestPins';
import { summarizePreference } from '../../feed/components/feedPreferenceHelpers';

export const LIFESTYLE_PREFS = [
  {
    id: 'cleanlinessPreferences',
    label: 'Cleanliness',
    hint: 'How important is cleanliness to you?',
    options: ['Very Important', 'Somewhat Important', 'Not Important'],
  },
  {
    id: 'guestPreferences',
    label: 'Guests',
    hint: 'How often do you have guests?',
    options: ['Very Often', 'Sometimes', 'Never'],
  },
  {
    id: 'smokerPreferences',
    label: 'Smoking',
    hint: 'Are you, or are you willing to live with, a smoker?',
    options: ['Yes', 'No', "Don't care"],
  },
  {
    id: 'petPreferences',
    label: 'Pets',
    hint: 'Do you have a pet, or would you like to live with pets?',
    options: ['Yes', 'No', "Don't care"],
  },
] as const;

export type LifestyleField = (typeof LIFESTYLE_PREFS)[number]['id'];

export type Panel =
  | 'menu'
  | 'email'
  | 'verify'
  | 'password'
  | 'profile'
  | 'photos'
  | 'prompts'
  | 'socials'
  | 'pinterest'
  | 'integrations'
  | 'integration'
  | 'neighborhood'
  | 'moveIn'
  | 'notifications'
  | 'privacy'
  | LifestyleField;

export const PANEL_TITLES: Record<Panel, string> = {
  menu: 'Settings and activity',
  email: 'Change email',
  verify: 'Verify identity',
  password: 'Change password',
  profile: 'Edit bio & details',
  photos: 'Edit photos',
  prompts: 'Fun questions',
  socials: 'Social links',
  pinterest: 'Pinterest board',
  integrations: 'Integration hub',
  integration: 'Integration hub',
  neighborhood: 'Neighborhood',
  moveIn: 'Move-in date',
  notifications: 'Notifications',
  privacy: 'Privacy & safety',
  cleanlinessPreferences: 'Cleanliness',
  guestPreferences: 'Guests',
  smokerPreferences: 'Smoking',
  petPreferences: 'Pets',
};

/**
 * Lifestyle question shown on a panel.
 * @param panel - Panel id.
 * @returns The question, or undefined for other panels.
 */
export function lifestyleField(panel: Panel) {
  return LIFESTYLE_PREFS.find((field) => field.id === panel);
}

/**
 * Whether any of a row's texts matches the settings search.
 * @param query - Search text.
 * @param parts - Row texts.
 * @returns True on a match or a blank query.
 */
export function settingsHit(
  query: string,
  ...parts: Array<string | false | null | undefined>
) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return parts.some((part) => String(part || '').toLowerCase().includes(needle));
}

/**
 * Saved answer for a lifestyle question.
 * @param user - Signed-in user.
 * @param field - Lifestyle field.
 * @returns The answer, or an empty string.
 */
export function lifestyleValueOf(user: FeedUser | null, field: LifestyleField): string {
  const value = user?.[field];
  return typeof value === 'string' ? value.trim() : '';
}

export type EditablePhoto = FeedImageEntry & {
  _id?: string;
  image: string;
  order?: number;
};

export type ProfilePatchResponse = {
  message?: string;
  error?: string | { message?: string };
  user?: FeedUser;
  images?: Array<{ image?: string; order?: number; _id?: string }>;
};

/**
 * Photos in display order.
 * @param list - Photos.
 * @returns A new sorted array.
 */
export function sortPhotos(list: EditablePhoto[]): EditablePhoto[] {
  return [...list].sort((a, b) => {
    const orderA = Number.isFinite(a?.order) ? Number(a.order) : 0;
    const orderB = Number.isFinite(b?.order) ? Number(b.order) : 0;
    return orderA - orderB;
  });
}

/**
 * Normalizes API photos into editable entries in display order.
 * @param raw - Photos from the API.
 * @param email - Owner email used by the image normaliser.
 * @returns The photos.
 */
export function toEditablePhotos(raw: unknown, email?: string | null): EditablePhoto[] {
  return sortPhotos(
    normalizeFeedImages(raw, email).filter(
      (entry): entry is EditablePhoto => Boolean(entry.image)
    )
  );
}

export type SocialProvider = SocialHandleProvider;

export const SOCIAL_PROVIDERS: {
  id: SocialProvider;
  label: string;
  normalize: (raw: string) => string;
  isValid: (value: string) => boolean;
  hint: string;
  invalidLabel: string;
}[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    normalize: normalizeInstagramHandleInput,
    isValid: isValidInstagramHandle,
    hint: 'Letters, numbers, periods, underscores',
    invalidLabel: '1–30 characters · letters, numbers, . _',
  },
  {
    id: 'twitter',
    label: 'X',
    normalize: normalizeTwitterHandleInput,
    isValid: isValidTwitterHandle,
    hint: 'Letters, numbers, underscores',
    invalidLabel: '1–15 characters · letters, numbers, _',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    normalize: normalizeTikTokHandleInput,
    isValid: isValidTikTokHandle,
    hint: 'Letters, numbers, periods, underscores',
    invalidLabel: '2–24 characters · letters, numbers, . _',
  },
];

/**
 * A verified social connection, if it has a handle.
 * @param user - Signed-in user.
 * @param provider - Social provider.
 * @returns The connection, or null.
 */
export function readConnection(user: FeedUser | null, provider: SocialProvider) {
  const connection = user?.socialConnections?.[provider];
  if (
    connection &&
    typeof connection === 'object' &&
    typeof connection.handle === 'string' &&
    connection.handle.trim()
  ) {
    return connection;
  }
  return null;
}

/**
 * Menu sublabel for the Pinterest row.
 * @param user - Signed-in user.
 * @returns Board name and pin count, or a prompt to add one.
 */
export function pinterestSublabel(user: FeedUser | null): string {
  const board = user?.pinterestBoard;
  if (!board?.url) return 'Not on your card yet';
  const name = board.name?.trim() || 'Board saved';
  const count = pinterestBoardView(user)?.pins.length ?? 0;
  if (!count) return name;
  return `${name} · ${count} pin${count === 1 ? '' : 's'}`;
}

/**
 * Menu sublabel for the social links row.
 * @param user - Signed-in user.
 * @returns How many are linked, or what to do first.
 */
export function socialSublabel(user: FeedUser | null): string {
  if (user?.isVerified !== true) return 'Verify identity to unlock';
  const verified = SOCIAL_PROVIDERS.filter((entry) =>
    Boolean(readConnection(user, entry.id))
  ).length;
  if (verified) return `${verified} linked`;
  const legacy = SOCIAL_PROVIDERS.filter((entry) =>
    Boolean(String(user?.[entry.id] || '').trim())
  ).length;
  if (legacy) return `${legacy} linked`;
  return 'Instagram, X, TikTok';
}

/**
 * Display name for a social provider.
 * @param provider - Social provider.
 * @returns The label.
 */
export function providerLabel(provider: SocialProvider): string {
  return SOCIAL_PROVIDERS.find((entry) => entry.id === provider)?.label || provider;
}

/**
 * Whether the user still needs to verify their identity.
 * @param user - Signed-in user.
 * @returns True when not verified.
 */
export function isIdentityIncomplete(user: FeedUser | null): boolean {
  if (!user) return true;
  return user.isVerified !== true;
}

/**
 * User-facing message for a failed request.
 * @param err - Thrown error.
 * @param fallback - Message when the error has none.
 * @returns The message.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message || fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/**
 * Maps saved prompts onto the catalog, matching by id or prompt text.
 * @param catalog - Prompt catalog.
 * @param prompts - User's saved prompts.
 * @returns Answers keyed by prompt id (blank for unanswered).
 */
export function answersFromUserPrompts(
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

/**
 * Menu sublabel for the fun questions row.
 * @param user - Signed-in user.
 * @returns How many are answered, or a prompt to answer.
 */
export function promptsSublabel(user: FeedUser | null): string {
  const prompts: FeedPrompt[] = Array.isArray(user?.prompts)
    ? user!.prompts!
    : [];
  const count = prompts.filter((p) => String(p?.answer || '').trim()).length;
  if (!count) return 'Answer prepicked funny prompts';
  return `${count} answered`;
}

/**
 * Menu sublabel for the move-in row.
 * @param user - Signed-in user.
 * @returns Date and flexibility, or "Not set".
 */
export function moveInSublabel(user: FeedUser | null): string {
  return summarizePreference('move', (user || null) as Record<string, unknown> | null);
}

/**
 * Applies a partial update to the user, keeping email set.
 * @param user - Current user.
 * @param patch - Changed fields.
 * @returns The merged user.
 */
export function mergeUserUpdate(
  user: FeedUser | null,
  patch: Partial<FeedUser>
): FeedUser {
  return {
    email: String(user?.email || patch.email || ''),
    ...(user || {}),
    ...patch,
  };
}
