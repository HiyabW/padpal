/**
 * Map lifestyle survey answers → emoji pills for the home card (KAN-9).
 * Only emits tags when the underlying field is present.
 */

export type LifestyleTag = { key: string; label: string };

const CLEANLINESS: Record<string, string> = {
  'Very Important': '🧼 Very Clean',
  'Somewhat Important': '🧼 Somewhat Clean',
  'Not Important': '🧼 Chill on Cleaning',
};

const SMOKER: Record<string, string> = {
  Yes: '🚬 Smokes',
  No: '🚭 No Smoking',
  "Don't care": '🚬 Sometimes',
};

const GUEST: Record<string, string> = {
  'Very Often': '👯‍♀️ Frequent Guests',
  Sometimes: '👯‍♀️ Sometimes Guests',
  Never: '🙅 No Guests',
};

const PET: Record<string, string> = {
  Yes: '🐾 Pet Friendly',
  No: '🚫 No Pets',
  "Don't care": '🐾 Neutral on Pets',
};

const GENDER: Record<string, string> = {
  Woman: '♀ Woman',
  Man: '♂ Man',
  Nonbinary: '⚧ Nonbinary',
  'Non binary': '⚧ Nonbinary',
};

export function lifestyleTagsFromUser(user: {
  cleanlinessPreferences?: string;
  smokerPreferences?: string;
  guestPreferences?: string;
  petPreferences?: string;
  gender?: string;
}): LifestyleTag[] {
  const tags: LifestyleTag[] = [];

  if (user.gender && GENDER[user.gender]) {
    tags.push({ key: 'gender', label: GENDER[user.gender] });
  }
  if (user.cleanlinessPreferences && CLEANLINESS[user.cleanlinessPreferences]) {
    tags.push({
      key: 'cleanliness',
      label: CLEANLINESS[user.cleanlinessPreferences],
    });
  }
  if (user.smokerPreferences && SMOKER[user.smokerPreferences]) {
    tags.push({ key: 'smoker', label: SMOKER[user.smokerPreferences] });
  }
  if (user.guestPreferences && GUEST[user.guestPreferences]) {
    tags.push({ key: 'guests', label: GUEST[user.guestPreferences] });
  }
  if (user.petPreferences && PET[user.petPreferences]) {
    tags.push({ key: 'pets', label: PET[user.petPreferences] });
  }

  return tags;
}

/** Survey hobby → emoji for “You guys both like…” chips (KAN-9 mockup). */
const HOBBY_EMOJI: Record<string, string> = {
  movies: '🍿',
  'video games': '🎮',
  gym: '🏋',
  hiking: '🏃',
  fashion: '👗',
  makeup: '💄',
  cooking: '🍳',
  photography: '📷',
  film: '📷',
  music: '🎵',
  art: '🎨',
  travel: '✈️',
  reading: '📚',
};

/** Normalize API hobby payloads (string[] or { label }[]) into lowercase labels. */
export function normalizeHobbyList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push(item.trim());
      continue;
    }
    if (item && typeof item === 'object') {
      const label =
        (item as { label?: unknown }).label ??
        (item as { name?: unknown }).name ??
        (item as { value?: unknown }).value;
      if (typeof label === 'string' && label.trim()) out.push(label.trim());
    }
  }
  return out;
}

export function sharedHobbyTags(
  theirs: string[] | undefined,
  ours: string[] | undefined
): string[] {
  const theirList = normalizeHobbyList(theirs);
  const ourList = normalizeHobbyList(ours);
  if (!theirList.length || !ourList.length) return [];
  const mine = new Set(ourList.map((h) => h.toLowerCase()));
  return theirList.filter((h) => mine.has(h.toLowerCase())).slice(0, 4);
}

/** Format a hobby for the shared-interest chip, e.g. "👗 fashion". */
export function hobbyChipLabel(hobby: string): string {
  const key = hobby.trim().toLowerCase();
  const emoji = HOBBY_EMOJI[key];
  const label = hobby.trim().toLowerCase();
  return emoji ? `${emoji} ${label}` : label;
}

export function ageFromBirthday(birthdayStr: string | undefined): number | null {
  if (!birthdayStr) return null;
  const today = new Date();
  const birthday = new Date(birthdayStr);
  if (Number.isNaN(birthday.getTime())) {
    const asNumber = Number(birthdayStr);
    return Number.isFinite(asNumber) ? asNumber : null;
  }
  let age = today.getFullYear() - birthday.getFullYear();
  const monthDiff = today.getMonth() - birthday.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthday.getDate())) {
    age -= 1;
  }
  return age;
}
