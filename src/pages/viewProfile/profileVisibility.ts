/**
 * @fileoverview Which profile to show on `/viewProfile` and which username the header shows,
 * avoiding flashes of a previously viewed profile.
 */

import type { FeedUser } from '../../types/feed';

/**
 * True when the loaded card belongs to the URL/auth profile id.
 * @param user - Loaded profile.
 * @param profileId - Target profile id.
 * @returns Whether they match.
 */
export function userMatchesProfileId(
  user: FeedUser | null | undefined,
  profileId: string | null | undefined
): boolean {
  if (!user || !profileId) return false;
  const target = String(profileId);
  const candidates = [user._id, user.id]
    .filter((value) => value != null && String(value) !== '')
    .map(String);
  return candidates.includes(target);
}

/**
 * Only shows a loaded card when it matches the target id. Prevents one-frame
 * flashes of a previously viewed profile (often the signed-in user) when
 * navigating to `/viewProfile?id=<other>` on the same route.
 * @param user - Loaded profile.
 * @param profileId - Target profile id.
 * @returns The user, or null when it is a different profile.
 */
export function visibleProfileUser(
  user: FeedUser | null | undefined,
  profileId: string | null | undefined
): FeedUser | null {
  return userMatchesProfileId(user, profileId) ? (user as FeedUser) : null;
}

/**
 * Username with one leading @.
 * @param user - Profile.
 * @returns "@name", or an empty string.
 */
export function displayUsername(user: FeedUser | null | undefined): string {
  if (!user) return '';
  const handle = String(user.username || '')
    .trim()
    .replace(/^@+/, '');
  return handle ? `@${handle}` : '';
}

/**
 * Own-profile chrome may fall back to auth; peer profiles must not, or the
 * header briefly shows the viewer's handle before the peer loads.
 * @param options - Loaded profile, signed-in user, and whether it is the viewer's own profile.
 * @returns The header username, or an empty string.
 */
export function chromeUsername(options: {
  profileUser: FeedUser | null | undefined;
  authUser: FeedUser | null | undefined;
  isOwnProfile: boolean;
}): string {
  const fromProfile = displayUsername(options.profileUser);
  if (fromProfile) return fromProfile;
  if (options.isOwnProfile) return displayUsername(options.authUser);
  return '';
}
