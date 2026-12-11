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

/** Strip leading emoji / pictographs so "👗 Fashion" matches "Fashion". */
export function hobbyMatchKey(hobby: string): string {
  return hobby
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '')
    .trim()
    .toLowerCase();
}

/** Normalize API hobby payloads (string[] or { label }[]) into display labels. */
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
  const mine = new Set(ourList.map((h) => hobbyMatchKey(h)));
  const seen = new Set<string>();
  const matched: string[] = [];
  for (const hobby of theirList) {
    const key = hobbyMatchKey(hobby);
    if (!mine.has(key) || seen.has(key)) continue;
    seen.add(key);
    matched.push(hobby);
    if (matched.length >= 4) break;
  }
  return matched;
}

/** Format a hobby for the shared-interest chip, e.g. "👗 fashion". */
export function hobbyChipLabel(hobby: string): string {
  const key = hobbyMatchKey(hobby);
  const emoji = HOBBY_EMOJI[key];
  if (emoji) return `${emoji} ${key}`;
  // Already emoji-prefixed from the API — keep original casing lightly normalized.
  if (/^[\p{Extended_Pictographic}]/u.test(hobby.trim())) {
    return hobby.trim().toLowerCase();
  }
  return key;
}

/**
 * Split "🧼 Very Clean" / "♀ Woman" into icon + text so flex can center them.
 * Returns icon: undefined when the label has no leading glyph.
 */
export function splitLeadingIcon(label: string): { icon?: string; text: string } {
  const trimmed = label.trim();
  if (!trimmed) return { text: '' };
  const match = trimmed.match(
    /^([\p{Extended_Pictographic}\p{So}\uFE0F\u200D]+)\s+(.+)$/u
  );
  if (!match) return { text: trimmed };
  return { icon: match[1], text: match[2] };
}

const NEW_HERE_MS = 30 * 24 * 60 * 60 * 1000;

function dateFromUnknown(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

/** Mongo ObjectId timestamp (first 4 bytes) when createdAt is missing. */
export function createdAtFromObjectId(id: unknown): Date | null {
  const raw =
    typeof id === 'string'
      ? id
      : id && typeof id === 'object' && '$oid' in (id as object)
        ? String((id as { $oid: unknown }).$oid)
        : id && typeof id === 'object' && 'toString' in (id as object)
          ? String(id)
          : '';
  if (!/^[a-fA-F0-9]{24}$/.test(raw)) return null;
  const seconds = Number.parseInt(raw.slice(0, 8), 16);
  if (!Number.isFinite(seconds)) return null;
  return new Date(seconds * 1000);
}

/** True when the account is under 30 days old (or explicitly flagged). */
export function isAccountNewHere(
  user: {
    joinedAt?: unknown;
    createdAt?: unknown;
    _id?: unknown;
    newHere?: unknown;
    isNew?: unknown;
    badge?: unknown;
  },
  nowMs: number = Date.now()
): boolean {
  if (user.newHere === true || user.isNew === true) return true;
  if (typeof user.badge === 'string' && /new here/i.test(user.badge)) return true;
  const created =
    dateFromUnknown(user.joinedAt) ??
    dateFromUnknown(user.createdAt) ??
    createdAtFromObjectId(user._id);
  if (!created) return false;
  return nowMs - created.getTime() < NEW_HERE_MS;
}

/** Verified badge next to name and age. Only the server flag counts. */
export function showVerifiedBadge(user: { isVerified?: boolean }): boolean {
  return user.isVerified === true;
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

export type ProfilePrompt = {
  prompt: string;
  answer: string;
  emoji?: string;
};

/** Normalize optional prompt payloads from the API. */
export function normalizePrompts(raw: unknown): ProfilePrompt[] {
  if (!Array.isArray(raw)) return [];
  const out: ProfilePrompt[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const prompt = (item as { prompt?: unknown; question?: unknown }).prompt
      ?? (item as { question?: unknown }).question;
    const answer = (item as { answer?: unknown; response?: unknown }).answer
      ?? (item as { response?: unknown }).response;
    const emoji = (item as { emoji?: unknown }).emoji;
    if (typeof prompt !== 'string' || !prompt.trim()) continue;
    if (typeof answer !== 'string' || !answer.trim()) continue;
    out.push({
      prompt: prompt.trim(),
      answer: answer.trim(),
      emoji: typeof emoji === 'string' && emoji.trim() ? emoji.trim() : undefined,
    });
  }
  return out;
}
