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
  /** Birthday string used for the leading zodiac About Me badge. */
  age?: string;
}): LifestyleTag[] {
  const tags: LifestyleTag[] = [];

  const zodiac = zodiacFromBirthday(user.age);
  if (zodiac) {
    tags.push({ key: zodiac.key, label: zodiac.label });
  }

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

/** Western zodiac glyph + name for About Me badges (e.g. "♍️ Virgo"). */
export type ZodiacBadge = { key: string; label: string };

const ZODIAC_SIGNS: Array<{
  key: string;
  name: string;
  emoji: string;
  /** Inclusive end as month*100 + day (Capricorn wraps year-end). */
  endMd: number;
}> = [
  { key: 'capricorn', name: 'Capricorn', emoji: '♑️', endMd: 119 },
  { key: 'aquarius', name: 'Aquarius', emoji: '♒️', endMd: 218 },
  { key: 'pisces', name: 'Pisces', emoji: '♓️', endMd: 320 },
  { key: 'aries', name: 'Aries', emoji: '♈️', endMd: 419 },
  { key: 'taurus', name: 'Taurus', emoji: '♉️', endMd: 520 },
  { key: 'gemini', name: 'Gemini', emoji: '♊️', endMd: 620 },
  { key: 'cancer', name: 'Cancer', emoji: '♋️', endMd: 722 },
  { key: 'leo', name: 'Leo', emoji: '♌️', endMd: 822 },
  { key: 'virgo', name: 'Virgo', emoji: '♍️', endMd: 922 },
  { key: 'libra', name: 'Libra', emoji: '♎️', endMd: 1022 },
  { key: 'scorpio', name: 'Scorpio', emoji: '♏️', endMd: 1121 },
  { key: 'sagittarius', name: 'Sagittarius', emoji: '♐️', endMd: 1221 },
];

/**
 * Parse month/day from feed birthday payloads.
 * Prefers YYYY-MM-DD calendar parts so UTC midnight does not shift the day.
 */
export function monthDayFromBirthday(
  birthdayStr: string | undefined
): { month: number; day: number } | null {
  if (!birthdayStr) return null;
  const trimmed = birthdayStr.trim();
  if (!trimmed) return null;
  // Plain ages like "24" are not birthdays.
  if (/^\d{1,3}$/.test(trimmed)) return null;

  const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return { month, day };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return { month: parsed.getMonth() + 1, day: parsed.getDate() };
}

/** Map a birthday string to a zodiac badge label, or null when unknown. */
export function zodiacFromBirthday(
  birthdayStr: string | undefined
): ZodiacBadge | null {
  const parts = monthDayFromBirthday(birthdayStr);
  if (!parts) return null;
  const md = parts.month * 100 + parts.day;
  // Capricorn spans Dec 22–Jan 19.
  if (md >= 1222 || md <= 119) {
    const cap = ZODIAC_SIGNS[0];
    return { key: cap.key, label: `${cap.emoji} ${cap.name}` };
  }
  for (let i = 1; i < ZODIAC_SIGNS.length; i += 1) {
    if (md <= ZODIAC_SIGNS[i].endMd) {
      const sign = ZODIAC_SIGNS[i];
      return { key: sign.key, label: `${sign.emoji} ${sign.name}` };
    }
  }
  return null;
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
