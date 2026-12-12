/**
 * @fileoverview Integration hub catalogue: the apps in hub order, their copy, and the hosts each
 * one may link to or load images from on the card.
 */

import type { IntegrationProvider } from '../../../../../types/feed';

/** How a provider's items render on the card. */
export type IntegrationLayout = 'games' | 'tracks' | 'posters' | 'video' | 'link' | 'pins';

export type IntegrationProviderInfo = {
  id: IntegrationProvider;
  name: string;
  /** Section heading on the card when the saved data has no title. */
  cardTitle: string;
  layout: IntegrationLayout;
  /** Settings hint: what to paste and where to find it. */
  hint: string;
  placeholder: string;
  linkHosts: string[];
  imageHosts: string[];
};

/** Most items a card section shows. */
export const MAX_INTEGRATION_ITEMS = 8;

/** Apps a user can show on their card at once (the Pinterest board counts). */
export const MAX_CARD_INTEGRATIONS = 2;

export const INTEGRATION_PROVIDERS: IntegrationProviderInfo[] = [
  {
    id: 'steam',
    name: 'Steam',
    cardTitle: 'Most played on Steam',
    layout: 'games',
    hint:
      'Paste your Steam profile link. Your game details need to be public so we can show what you play most.',
    placeholder: 'https://steamcommunity.com/id/you',
    linkHosts: ['store.steampowered.com', 'steamcommunity.com'],
    imageHosts: ['.steamstatic.com'],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    cardTitle: 'Pinterest',
    layout: 'pins',
    hint: 'Paste a public board. The latest 10 pins show on your card.',
    placeholder: 'https://www.pinterest.com/you/mood-board/',
    linkHosts: ['www.pinterest.com', 'pinterest.com'],
    imageHosts: ['i.pinimg.com'],
  },
  {
    id: 'spotify',
    name: 'Spotify',
    cardTitle: 'On repeat',
    layout: 'tracks',
    hint:
      'Paste a playlist, album or artist link. In Spotify tap Share, then Copy link. Your Wrapped playlist works too.',
    placeholder: 'https://open.spotify.com/playlist/…',
    linkHosts: ['open.spotify.com'],
    imageHosts: ['i.scdn.co', 'mosaic.scdn.co', '.spotifycdn.com'],
  },
  {
    id: 'appleMusic',
    name: 'Apple Music',
    cardTitle: 'On repeat',
    layout: 'tracks',
    hint: 'Paste a public playlist, album or artist link. In Apple Music tap Share, then Copy Link.',
    placeholder: 'https://music.apple.com/us/playlist/…',
    linkHosts: ['music.apple.com'],
    imageHosts: ['.mzstatic.com'],
  },
  {
    id: 'letterboxd',
    name: 'Letterboxd',
    cardTitle: 'Recently watched',
    layout: 'posters',
    hint: 'Paste your Letterboxd profile link. Your latest films show on your card.',
    placeholder: 'https://letterboxd.com/you/',
    linkHosts: ['letterboxd.com'],
    imageHosts: ['a.ltrbxd.com'],
  },
  {
    id: 'goodreads',
    name: 'Goodreads',
    cardTitle: 'Favorite books',
    layout: 'posters',
    hint:
      'Paste your Goodreads profile link. Your favorite books and what you’re reading show on your card.',
    placeholder: 'https://www.goodreads.com/user/show/…',
    linkHosts: ['www.goodreads.com', 'goodreads.com'],
    imageHosts: ['i.gr-assets.com', 'images-na.ssl-images-amazon.com', 'm.media-amazon.com'],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    cardTitle: 'On YouTube',
    layout: 'video',
    hint: 'Paste a video or playlist link, like your channel trailer or a playlist you love.',
    placeholder: 'https://www.youtube.com/watch?v=…',
    linkHosts: ['www.youtube.com', 'youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'],
    imageHosts: ['i.ytimg.com'],
  },
  {
    id: 'strava',
    name: 'Strava',
    cardTitle: 'On Strava',
    layout: 'link',
    hint:
      'Paste your Strava profile link. Strava keeps activities private to signed-in members, so your card links to your profile.',
    placeholder: 'https://www.strava.com/athletes/…',
    linkHosts: ['www.strava.com', 'strava.com'],
    imageHosts: [],
  },
];

/**
 * Looks up a provider by id.
 * @param id - Provider id.
 * @returns The provider, or undefined.
 */
export function integrationProvider(id: string): IntegrationProviderInfo | undefined {
  return INTEGRATION_PROVIDERS.find((entry) => entry.id === id);
}

/**
 * Whether a hostname matches an allowlist entry (a leading dot allows subdomains).
 * @param hostname - URL hostname.
 * @param hosts - Allowlist.
 * @returns True on a match.
 */
export function hostAllowed(hostname: string, hosts: string[]): boolean {
  const host = hostname.toLowerCase();
  return hosts.some((entry) =>
    entry.startsWith('.') ? host.endsWith(entry) && host.length > entry.length : host === entry
  );
}
