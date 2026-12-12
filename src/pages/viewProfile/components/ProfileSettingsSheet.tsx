import React, { useEffect, useMemo, useRef, useState } from 'react';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded';
import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded';
import AddCircleOutlineRoundedIcon from '@mui/icons-material/AddCircleOutlineRounded';
import CollectionsOutlinedIcon from '@mui/icons-material/CollectionsOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import CleaningServicesOutlinedIcon from '@mui/icons-material/CleaningServicesOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SmokeFreeOutlinedIcon from '@mui/icons-material/SmokeFreeOutlined';
import PetsOutlinedIcon from '@mui/icons-material/PetsOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import PrivacyTipOutlinedIcon from '@mui/icons-material/PrivacyTipOutlined';
import Switch from '@mui/material/Switch';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import CircularProgress from '@mui/material/CircularProgress';
import { useAuth } from '../../../context/AuthContext';
import { applyTheme, readStoredTheme, THEME_EVENT } from '../../../themeMode';
import { apiFetch, ApiError } from '../../../api/client';
import {
  FALLBACK_PROMPT_CATALOG,
  MAX_PROMPT_ANSWERS,
  MIN_PROMPT_ANSWERS,
  buildPromptAnswersPayload,
  countAnsweredPrompts,
  fetchPromptCatalog,
  type PromptCatalogEntry,
} from '../../../api/prompts';
import { checkUsernameAvailable } from '../../../api/username';
import {
  checkSocialHandleAvailable,
  isValidInstagramHandle,
  isValidTikTokHandle,
  isValidTwitterHandle,
  normalizeInstagramHandleInput,
  normalizeTikTokHandleInput,
  normalizeTwitterHandleInput,
  type SocialHandleProvider,
} from '../../../api/socialHandle';
import DebouncedHandleField from '../../../components/DebouncedHandleField';
import { Skeleton } from '../../../components/skeleton';
import { PrimaryButton, SelectionPill } from '../../../components/ui';
import { ROUTES, appNavigate } from '../../../navigation';
import { isIosApp, useEdgeSwipeBack } from '../../../components/nav/useEdgeSwipeBack';
import { uploadProfileImage } from '../../../utils/uploadImage';
import { normalizeFeedImages } from '../../../utils/feedImages';
import type { FeedImageEntry, FeedPrompt, FeedUser } from '../../../types/feed';
import type { UsernameAvailabilityStatus } from '../../onboarding/steps/usernameAvailability';
import PinterestIcon from '../../feed/components/UserCard/PinterestIcon';
import { pinterestBoardView } from '../../feed/components/UserCard/pinterestPins';
import { isValidUsername } from '../../onboarding/steps';
import CityStep from '../../onboarding/steps/CityStep';
import MoveInStep from '../../onboarding/steps/MoveInStep';
import {
  isFutureMoveInDate,
  localDateToUtcPayload,
  normalizeFlexibilityMonths,
  utcPayloadToLocalDate,
} from '../../onboarding/steps/datePillHelpers';
import { summarizePreference } from '../../feed/components/feedPreferenceHelpers';
import ChatListSearch from '../../chat/components/chatListSearch';
import IdentityVerifyFlow from './identity/IdentityVerifyFlow';
import './ProfileSettingsSheet.css';

const MAX_PROFILE_PHOTOS = 3;
/** Keep in sync with `--pp-motion-sheet-duration` (0.34s). */
const SHEET_MOTION_MS = 340;

function SettingsPrimaryButton({
  children,
  type = 'submit',
  busy = false,
  disabled = false,
  onClick,
}: {
  children: React.ReactNode;
  type?: 'submit' | 'button';
  busy?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <PrimaryButton
      type={type}
      variant="primary"
      fullWidth
      loading={busy}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </PrimaryButton>
  );
}

export type ProfileSettingsSheetProps = {
  open: boolean;
  onClose: () => void;
  user: FeedUser | null;
  images?: FeedImageEntry[];
  onUserUpdated?: (user: FeedUser) => void;
  onImagesUpdated?: (images: FeedImageEntry[]) => void;
  /** Deep links cover the page immediately. The gear icon still slides in. */
  entrance?: 'slide' | 'immediate';
  /** Open a nested editor when settings load from a deep link (e.g. OAuth return). */
  initialPanel?:
    | 'menu'
    | 'email'
    | 'verify'
    | 'password'
    | 'profile'
    | 'photos'
    | 'prompts'
    | 'socials'
    | 'pinterest'
    | 'neighborhood'
    | 'moveIn'
    | 'notifications'
    | 'privacy'
    | 'cleanlinessPreferences'
    | 'guestPreferences'
    | 'smokerPreferences'
    | 'petPreferences';
};

const LIFESTYLE_PREFS = [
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

type LifestyleField = (typeof LIFESTYLE_PREFS)[number]['id'];

const LIFESTYLE_ICONS: Record<LifestyleField, React.ReactNode> = {
  cleanlinessPreferences: <CleaningServicesOutlinedIcon fontSize="small" />,
  guestPreferences: <GroupsOutlinedIcon fontSize="small" />,
  smokerPreferences: <SmokeFreeOutlinedIcon fontSize="small" />,
  petPreferences: <PetsOutlinedIcon fontSize="small" />,
};

type Panel =
  | 'menu'
  | 'email'
  | 'verify'
  | 'password'
  | 'profile'
  | 'photos'
  | 'prompts'
  | 'socials'
  | 'pinterest'
  | 'neighborhood'
  | 'moveIn'
  | 'notifications'
  | 'privacy'
  | LifestyleField;

const PANEL_TITLES: Record<Panel, string> = {
  menu: 'Settings and activity',
  email: 'Change email',
  verify: 'Verify identity',
  password: 'Change password',
  profile: 'Edit bio & details',
  photos: 'Edit photos',
  prompts: 'Fun questions',
  socials: 'Social links',
  pinterest: 'Pinterest board',
  neighborhood: 'Neighborhood',
  moveIn: 'Move-in date',
  notifications: 'Notifications',
  privacy: 'Privacy & safety',
  cleanlinessPreferences: 'Cleanliness',
  guestPreferences: 'Guests',
  smokerPreferences: 'Smoking',
  petPreferences: 'Pets',
};

function lifestyleField(panel: Panel) {
  return LIFESTYLE_PREFS.find((field) => field.id === panel);
}

function settingsHit(
  query: string,
  ...parts: Array<string | false | null | undefined>
) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return parts.some((part) => String(part || '').toLowerCase().includes(needle));
}

function lifestyleValueOf(user: FeedUser | null, field: LifestyleField): string {
  const value = user?.[field];
  return typeof value === 'string' ? value.trim() : '';
}

type EditablePhoto = FeedImageEntry & {
  _id?: string;
  image: string;
  order?: number;
};

type ProfilePatchResponse = {
  message?: string;
  error?: string | { message?: string };
  user?: FeedUser;
  images?: Array<{ image?: string; order?: number; _id?: string }>;
};

function sortPhotos(list: EditablePhoto[]): EditablePhoto[] {
  return [...list].sort((a, b) => {
    const orderA = Number.isFinite(a?.order) ? Number(a.order) : 0;
    const orderB = Number.isFinite(b?.order) ? Number(b.order) : 0;
    return orderA - orderB;
  });
}

function toEditablePhotos(raw: unknown, email?: string | null): EditablePhoto[] {
  return sortPhotos(
    normalizeFeedImages(raw, email).filter(
      (entry): entry is EditablePhoto => Boolean(entry.image)
    )
  );
}

function PhotoThumb({ src, alt }: { src: string; alt: string }) {
  const [ready, setReady] = useState(false);

  return (
    <span className="pp-profile-settings__photo-thumb">
      {ready ? null : (
        <Skeleton className="pp-profile-settings__photo-thumb-pending" />
      )}
      <img
        src={src}
        alt={alt}
        className={
          ready
            ? 'pp-profile-settings__photo-thumb-img'
            : 'pp-profile-settings__photo-thumb-img pp-profile-settings__photo-thumb-img--pending'
        }
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
      />
    </span>
  );
}

type SocialProvider = SocialHandleProvider;

const SOCIAL_PROVIDERS: {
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

function readConnection(user: FeedUser | null, provider: SocialProvider) {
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

function pinterestSublabel(user: FeedUser | null): string {
  const board = user?.pinterestBoard;
  if (!board?.url) return 'Not on your card yet';
  const name = board.name?.trim() || 'Board saved';
  const count = pinterestBoardView(user)?.pins.length ?? 0;
  if (!count) return name;
  return `${name} · ${count} pin${count === 1 ? '' : 's'}`;
}

function socialSublabel(user: FeedUser | null): string {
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

function providerLabel(provider: SocialProvider): string {
  return SOCIAL_PROVIDERS.find((entry) => entry.id === provider)?.label || provider;
}

function isIdentityIncomplete(user: FeedUser | null): boolean {
  if (!user) return true;
  return user.isVerified !== true;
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
  const prompts: FeedPrompt[] = Array.isArray(user?.prompts)
    ? user!.prompts!
    : [];
  const count = prompts.filter((p) => String(p?.answer || '').trim()).length;
  if (!count) return 'Answer prepicked funny prompts';
  return `${count} answered`;
}

function moveInSublabel(user: FeedUser | null): string {
  return summarizePreference('move', (user || null) as Record<string, unknown> | null);
}

function mergeUserUpdate(
  user: FeedUser | null,
  patch: Partial<FeedUser>
): FeedUser {
  return {
    email: String(user?.email || patch.email || ''),
    ...(user || {}),
    ...patch,
  };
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
  disabled?: boolean;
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
  disabled = false,
}: RowProps) {
  return (
    <button
      type="button"
      className={`pp-profile-settings__row${
        danger ? ' pp-profile-settings__row--danger' : ''
      }${signOut ? ' pp-profile-settings__row--signout' : ''}${
        disabled ? ' pp-profile-settings__row--disabled' : ''
      }`}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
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
  images = [],
  onUserUpdated,
  onImagesUpdated,
  entrance = 'slide',
  initialPanel = 'menu',
}: ProfileSettingsSheetProps) {
  const { clearUser } = useAuth();
  const [panel, setPanel] = useState<Panel>(
    (initialPanel as Panel) || 'menu'
  );
  const [email, setEmail] = useState(String(user?.email || ''));
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bio, setBio] = useState(String(user?.bio || ''));
  const [name, setName] = useState(String(user?.name || ''));
  const [username, setUsername] = useState(
    String(user?.username || '').replace(/^@/, '')
  );
  const [promptCatalog, setPromptCatalog] = useState<PromptCatalogEntry[]>(
    FALLBACK_PROMPT_CATALOG
  );
  const [promptAnswers, setPromptAnswers] = useState<Record<string, string>>({});
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [neighborhoodId, setNeighborhoodId] = useState(
    typeof user?.neighborhoodId === 'string' ? user.neighborhoodId : ''
  );
  const [moveDate, setMoveDate] = useState<Date | null>(() =>
    utcPayloadToLocalDate(user?.expectedMoveOut)
  );
  const [moveFlexibility, setMoveFlexibility] = useState(() =>
    normalizeFlexibilityMonths(user?.moveInFlexibilityMonths)
  );
  const [savingProvider, setSavingProvider] = useState<SocialProvider | null>(null);
  const [draftHandles, setDraftHandles] = useState<Record<SocialProvider, string>>({
    instagram: '',
    twitter: '',
    tiktok: '',
  });
  const [handleStatus, setHandleStatus] = useState<
    Record<SocialProvider, UsernameAvailabilityStatus>
  >({
    instagram: 'idle',
    twitter: 'idle',
    tiktok: 'idle',
  });
  const [pinterestUrl, setPinterestUrl] = useState('');
  const [lifestyleValue, setLifestyleValue] = useState('');
  const [photos, setPhotos] = useState<EditablePhoto[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  // Slide-in starts offscreen so the first paint can land at translateX(100%)
  // before `is-menu-entered` flips. A deep link covers the page on that paint.
  const coverOnFirstPaint = open && entrance === 'immediate';
  const [rendered, setRendered] = useState(coverOnFirstPaint);
  const [menuEntered, setMenuEntered] = useState(coverOnFirstPaint);
  const [pushed, setPushed] = useState(
    coverOnFirstPaint && Boolean(initialPanel && initialPanel !== 'menu')
  );
  const [menuInstant, setMenuInstant] = useState(coverOnFirstPaint);
  const [appearance, setAppearance] = useState(readStoredTheme);
  const [appearanceError, setAppearanceError] = useState('');
  const [settingsQuery, setSettingsQuery] = useState('');
  const [settingsMotion, setSettingsMotion] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const photosLoadGenRef = useRef(0);
  const editorBackTimerRef = useRef<number | null>(null);
  const enterFrameRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);
  const coveredFromUrlRef = useRef(coverOnFirstPaint);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const panelRef = useRef<Panel>('menu');
  panelRef.current = panel;
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const optionPaneRef = useRef<HTMLDivElement | null>(null);
  const handleBackRef = useRef<() => void>(() => {});

  useEdgeSwipeBack({
    enabled: isIosApp && open && menuEntered,
    onBack: () => handleBackRef.current(),
    getTarget: () =>
      panelRef.current === 'menu' ? sheetRef.current : optionPaneRef.current,
  });

  const scheduleEntered = (apply: () => void) => {
    if (enterFrameRef.current != null) {
      window.cancelAnimationFrame(enterFrameRef.current);
    }
    enterFrameRef.current = window.requestAnimationFrame(() => {
      enterFrameRef.current = window.requestAnimationFrame(() => {
        enterFrameRef.current = null;
        apply();
      });
    });
  };

  const identityIncomplete = useMemo(
    () => isIdentityIncomplete(user),
    [user]
  );

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      setAppearance(detail === 'light' ? 'light' : 'dark');
    };
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  useEffect(() => {
    if (open) {
      const arriving = !wasOpenRef.current;
      wasOpenRef.current = true;
      // A parent re-render while the sheet is open (the theme toggle)
      // must not replay the slide or clear the search.
      if (arriving) {
        if (editorBackTimerRef.current != null) {
          window.clearTimeout(editorBackTimerRef.current);
          editorBackTimerRef.current = null;
        }
        const coverImmediately = entrance === 'immediate';
        if (coverImmediately) coveredFromUrlRef.current = true;
        setRendered(true);
        const startPanel = (initialPanel as Panel) || 'menu';
        setBusy(false);
        setPassword('');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setDeleteConfirm(false);
        setSettingsQuery('');
        setSettingsMotion(false);
        setSavingProvider(null);
        setDraftHandles({ instagram: '', twitter: '', tiktok: '' });
        setHandleStatus({ instagram: 'idle', twitter: 'idle', tiktok: 'idle' });
        setStatus(null);

        setPanel(startPanel);
        setMenuInstant(coverImmediately);
        setMenuEntered(coverImmediately);
        setPushed(coverImmediately && startPanel !== 'menu');
        if (startPanel === 'profile') {
          setBio(String(user?.bio || ''));
          setName(String(user?.name || ''));
          setUsername(String(user?.username || '').replace(/^@/, ''));
        }
        if (startPanel === 'photos') {
          setPhotos(toEditablePhotos(images, user?.email));
          void loadPhotos();
        }
        if (!coverImmediately) {
          scheduleEntered(() => {
            setMenuEntered(true);
            if (startPanel !== 'menu') {
              scheduleEntered(() => setPushed(true));
            }
          });
        }
      }

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return;
        // Option pages are full-screen — only the back control leaves them.
        if (panelRef.current !== 'menu') return;
        onCloseRef.current();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }

    if (!wasOpenRef.current) return undefined;
    wasOpenRef.current = false;
    coveredFromUrlRef.current = false;
    if (enterFrameRef.current != null) {
      window.cancelAnimationFrame(enterFrameRef.current);
      enterFrameRef.current = null;
    }
    setMenuEntered(false);
    setPushed(false);
    setMenuInstant(false);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setPanel('menu');
      setStatus(null);
      setBusy(false);
      setPassword('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setDeleteConfirm(false);
      setSettingsQuery('');
      setSettingsMotion(false);
    }, SHEET_MOTION_MS);
    return () => window.clearTimeout(timer);
    // onClose is read via ref so parent re-renders after save do not remount this panel.
  }, [open, entrance, initialPanel]);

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

  useEffect(
    () => () => {
      if (editorBackTimerRef.current != null) {
        window.clearTimeout(editorBackTimerRef.current);
      }
    },
    []
  );

  if (!rendered) return null;

  const toggleAppearance = async (darkOn: boolean) => {
    const next = darkOn ? 'dark' : 'light';
    const previous = appearance;
    setAppearanceError('');
    setAppearance(next);
    applyTheme(next);
    try {
      await apiFetch('/auth/theme', {
        method: 'POST',
        body: JSON.stringify({ theme: next }),
      });
      if (user && onUserUpdated) onUserUpdated({ ...user, theme: next });
    } catch (err) {
      setAppearance(previous);
      applyTheme(previous);
      setAppearanceError(
        err instanceof Error ? err.message : 'Could not save appearance.'
      );
    }
  };

  const resetTransient = () => {
    setStatus(null);
    setBusy(false);
    setPassword('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setDeleteConfirm(false);
  };

  const beginPush = (next: Panel) => {
    if (editorBackTimerRef.current != null) {
      window.clearTimeout(editorBackTimerRef.current);
      editorBackTimerRef.current = null;
    }
    setPanel(next);
    setPushed(false);
    scheduleEntered(() => setPushed(true));
  };

  const handleClose = () => {
    onCloseRef.current();
  };

  const handleBack = () => {
    if (panel === 'menu') {
      handleClose();
      return;
    }
    resetTransient();
    setPushed(false);
    if (editorBackTimerRef.current != null) {
      window.clearTimeout(editorBackTimerRef.current);
    }
    editorBackTimerRef.current = window.setTimeout(() => {
      editorBackTimerRef.current = null;
      setPanel('menu');
    }, SHEET_MOTION_MS);
  };
  handleBackRef.current = handleBack;

  async function patchProfile(
    payload: Record<string, unknown>,
    fallbackMessage: string
  ): Promise<ProfilePatchResponse> {
    const response = await apiFetch('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const data = (await response.json().catch(() => ({}))) as ProfilePatchResponse;
    if (!response.ok) {
      const nested =
        typeof data.error === 'object' && data.error
          ? data.error.message
          : undefined;
      throw new Error(
        data.message ||
          (typeof data.error === 'string' ? data.error : nested) ||
          fallbackMessage
      );
    }
    return data;
  }

  async function loadPhotos() {
    const loadGen = ++photosLoadGenRef.current;
    setPhotosLoading(true);
    try {
      const response = await apiFetch('/feed/getUser', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.message || data.error || 'Could not load photos.'
        );
      }
      if (loadGen !== photosLoadGenRef.current) return;
      setPhotos(toEditablePhotos(data?.images, user?.email));
    } catch (err) {
      if (loadGen !== photosLoadGenRef.current) return;
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not load photos.'),
      });
    } finally {
      if (loadGen === photosLoadGenRef.current) {
        setPhotosLoading(false);
      }
    }
  }

  const openPanel = (next: Panel) => {
    resetTransient();
    if (next === 'email') setEmail(String(user?.email || ''));
    if (next === 'profile') {
      setBio(String(user?.bio || ''));
      setName(String(user?.name || ''));
      setUsername(String(user?.username || '').replace(/^@/, ''));
    }
    if (next === 'photos') {
      setPhotos((current) =>
        current.length ? current : toEditablePhotos(images, user?.email)
      );
      beginPush(next);
      void loadPhotos();
      return;
    }
    if (next === 'prompts') {
      setPromptAnswers(answersFromUserPrompts(promptCatalog, user?.prompts));
    }
    if (next === 'neighborhood') {
      setNeighborhoodId(typeof user?.neighborhoodId === 'string' ? user.neighborhoodId : '');
    }
    if (next === 'moveIn') {
      setMoveDate(utcPayloadToLocalDate(user?.expectedMoveOut));
      setMoveFlexibility(
        normalizeFlexibilityMonths(user?.moveInFlexibilityMonths)
      );
    }
    const lifestyle = lifestyleField(next);
    if (lifestyle) {
      setLifestyleValue(lifestyleValueOf(user, lifestyle.id));
    }
    if (next === 'pinterest') {
      setPinterestUrl(String(user?.pinterestBoard?.url || ''));
    }
    beginPush(next);
  };

  function applyProfileUser(data: ProfilePatchResponse, clearedBoard = false) {
    if (!user) return;
    onUserUpdated?.({
      ...user,
      ...(data.user || {}),
      pinterestBoard: clearedBoard
        ? null
        : data.user?.pinterestBoard ?? user.pinterestBoard ?? null,
    });
  }

  async function submitPinterest(event: React.FormEvent) {
    event.preventDefault();
    const url = pinterestUrl.trim();
    if (!url) {
      setStatus({ type: 'error', message: 'Paste a Pinterest board link.' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const data = await patchProfile(
        { pinterestBoardUrl: url },
        'Could not save that board.'
      );
      applyProfileUser(data);
      const count = data.user?.pinterestBoard?.pins?.length ?? 0;
      setStatus({
        type: 'success',
        message: count
          ? `Saved. The latest ${count} ${count === 1 ? 'pin shows' : 'pins show'} on your card.`
          : 'Saved the board, but it has no public pins yet.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not save that board.'),
      });
    } finally {
      setBusy(false);
    }
  }

  async function clearPinterest() {
    setBusy(true);
    setStatus(null);
    try {
      const data = await patchProfile(
        { pinterestBoardUrl: '' },
        'Could not remove that board.'
      );
      applyProfileUser(data, true);
      setPinterestUrl('');
      setStatus({ type: 'success', message: 'Removed the board from your card.' });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not remove that board.'),
      });
    } finally {
      setBusy(false);
    }
  }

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
    const nextUsername = username.trim().replace(/^@/, '').toLowerCase();
    if (!isValidUsername(nextUsername)) {
      setStatus({
        type: 'error',
        message: 'Username must be 3–20 characters (letters, numbers, underscores).',
      });
      setBusy(false);
      return;
    }

    try {
      const available = await checkUsernameAvailable(nextUsername);
      if (!available) {
        setStatus({
          type: 'error',
          message: 'That username is taken. Try another.',
        });
        setBusy(false);
        return;
      }
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not verify username.'),
      });
      setBusy(false);
      return;
    }

    const next = {
      bio: bio.trim(),
      name: name.trim(),
      username: nextUsername,
    };
    try {
      const data = await patchProfile(next, 'Could not save profile.');
      const updatedUser = mergeUserUpdate(user, {
        ...(data.user || {}),
        ...next,
      });
      setStatus({ type: 'success', message: 'Profile updated.' });
      onUserUpdated?.(updatedUser);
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
    const answered = countAnsweredPrompts(promptAnswers);
    if (answered < MIN_PROMPT_ANSWERS) {
      setStatus({
        type: 'error',
        message: 'Answer at least one fun question.',
      });
      return;
    }
    if (answered > MAX_PROMPT_ANSWERS) {
      setStatus({
        type: 'error',
        message: `You can answer up to ${MAX_PROMPT_ANSWERS} fun questions.`,
      });
      return;
    }

    const prompts = buildPromptAnswersPayload(
      promptCatalog,
      promptAnswers,
      MAX_PROMPT_ANSWERS
    );

    setBusy(true);
    setStatus(null);
    try {
      const data = await patchProfile({ prompts }, 'Could not save prompts.');
      const updatedUser = mergeUserUpdate(user, {
        ...(data.user || {}),
        prompts,
      });
      setStatus({ type: 'success', message: 'Fun questions updated.' });
      onUserUpdated?.(updatedUser);
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not save fun questions.'),
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveSocialHandle(provider: SocialProvider) {
    const entry = SOCIAL_PROVIDERS.find((item) => item.id === provider);
    const handle = draftHandles[provider].trim();
    if (
      !entry ||
      !handle ||
      !entry.isValid(handle) ||
      handleStatus[provider] !== 'available'
    ) {
      setStatus({
        type: 'error',
        message: `Enter a real ${providerLabel(provider)} handle first.`,
      });
      return;
    }

    setBusy(true);
    setSavingProvider(provider);
    setStatus(null);
    try {
      const response = await apiFetch(`/auth/social/${provider}/handle`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        user?: Partial<FeedUser>;
        error?: { message?: string };
      };
      if (!response.ok) {
        throw new ApiError(
          data.error?.message || `Could not save ${providerLabel(provider)}.`,
          { status: response.status }
        );
      }
      const updatedUser = mergeUserUpdate(user, data.user || {});
      setDraftHandles((prev) => ({ ...prev, [provider]: '' }));
      setHandleStatus((prev) => ({ ...prev, [provider]: 'idle' }));
      onUserUpdated?.(updatedUser);
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, `Could not save ${providerLabel(provider)}.`),
      });
    } finally {
      setBusy(false);
      setSavingProvider(null);
    }
  }

  async function disconnectSocial(provider: SocialProvider) {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch(`/auth/social/${provider}`, {
        method: 'DELETE',
      });
      const data = (await response.json().catch(() => ({}))) as {
        user?: Partial<FeedUser>;
      };
      if (!response.ok) {
        throw new ApiError('Could not disconnect account.', {
          status: response.status,
        });
      }
      const updatedUser = mergeUserUpdate(user, {
        ...(data.user || {}),
        [provider]: '',
        socialConnections: {
          ...(user?.socialConnections || {}),
          ...(data.user?.socialConnections || {}),
          [provider]: null,
        },
      });
      setStatus({
        type: 'success',
        message: `${providerLabel(provider)} disconnected.`,
      });
      onUserUpdated?.(updatedUser);
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not disconnect account.'),
      });
    } finally {
      setBusy(false);
    }
  }

  const movePhoto = (index: number, direction: -1 | 1) => {
    setPhotos((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      return next;
    });
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setStatus(null);
  };

  async function handleAddPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!selected.length) return;

    const remaining = MAX_PROFILE_PHOTOS - photos.length;
    if (remaining <= 0) {
      setStatus({
        type: 'error',
        message: `You can upload up to ${MAX_PROFILE_PHOTOS} photos.`,
      });
      return;
    }

    const files = selected.slice(0, remaining);
    photosLoadGenRef.current += 1;
    setUploadingPhoto(true);
    setStatus(null);
    const uploaded: EditablePhoto[] = [];
    try {
      for (const file of files) {
        const imageUrl = await uploadProfileImage(file);
        uploaded.push({
          _id: `pending-${Date.now()}-${uploaded.length}`,
          image: imageUrl,
          order: photos.length + uploaded.length,
        });
      }
      setPhotos((prev) =>
        [...prev, ...uploaded].slice(0, MAX_PROFILE_PHOTOS)
      );
      if (selected.length > files.length) {
        setStatus({
          type: 'success',
          message: `Added ${files.length} of ${selected.length} — limit is ${MAX_PROFILE_PHOTOS} photos.`,
        });
      }
    } catch (err) {
      if (uploaded.length) {
        setPhotos((prev) =>
          [...prev, ...uploaded].slice(0, MAX_PROFILE_PHOTOS)
        );
      }
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not upload photo.'),
      });
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function submitPhotos(event: React.FormEvent) {
    event.preventDefault();
    if (!photos.length) {
      setStatus({
        type: 'error',
        message: 'Keep at least one photo on your profile.',
      });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      const imageUrls = photos
        .map((photo) => String(photo.image || '').trim())
        .filter(Boolean);
      const data = await patchProfile(
        { images: imageUrls },
        'Could not save photos.'
      );

      let nextPhotos: EditablePhoto[];
      try {
        const response = await apiFetch('/feed/getUser', {
          method: 'POST',
          body: JSON.stringify({}),
        });
        const fresh = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error('reload failed');
        nextPhotos = sortPhotos(
          normalizeFeedImages(fresh?.images, user?.email).filter(
            (entry): entry is EditablePhoto => Boolean(entry.image)
          ) as EditablePhoto[]
        );
      } catch {
        nextPhotos = Array.isArray(data.images)
          ? sortPhotos(
              data.images
                .map((entry, index) => ({
                  _id: entry._id || `saved-${index}`,
                  image: String(entry.image || ''),
                  order: Number.isFinite(entry.order) ? Number(entry.order) : index,
                }))
                .filter((entry) => entry.image)
            )
          : imageUrls.map((image, index) => ({
              _id: `saved-${index}`,
              image,
              order: index,
            }));
      }

      setPhotos(nextPhotos);
      onImagesUpdated?.(nextPhotos);
      if (data.user && user) {
        onUserUpdated?.({ ...user, ...data.user });
      }
      setStatus({
        type: 'success',
        message: 'Photos saved. The first photo is your chat photo.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        message: apiErrorMessage(err, 'Could not save photos.'),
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

  const emailSublabel = user?.email
    ? `Password, email, and account info · ${String(user.email)}`
    : 'Password, email, and account info';
  const verifySublabel = identityIncomplete
    ? 'Verify your identity with Stripe'
    : 'Verified';
  const neighborhoodSublabel =
    typeof user?.neighborhood === 'string' && user.neighborhood
      ? user.neighborhood
      : 'Los Angeles or New York';
  const photosSublabel = 'Add, remove, or reorder your pictures';
  const promptsRowSublabel = promptsSublabel(user);
  const moveInRowSublabel = moveInSublabel(user);
  const socialsRowSublabel = socialSublabel(user);
  const pinterestRowSublabel = pinterestSublabel(user);
  const hasPinterestBoard = Boolean(user?.pinterestBoard?.url);
  const savedPinterest = pinterestBoardView(user);

  const lifestyleRows = LIFESTYLE_PREFS.filter((field) =>
    settingsHit(
      settingsQuery,
      'Match preferences',
      field.label,
      lifestyleValueOf(user, field.id) || 'Not set'
    )
  );
  const showEmail = settingsHit(
    settingsQuery,
    'Your account',
    'Change email',
    emailSublabel
  );
  const showVerify = settingsHit(
    settingsQuery,
    'Your account',
    'Complete your profile',
    verifySublabel
  );
  const showPassword = settingsHit(
    settingsQuery,
    'Your account',
    'Change password'
  );
  const showProfile = settingsHit(
    settingsQuery,
    'Your account',
    'Edit bio & details'
  );
  const showPhotos = settingsHit(
    settingsQuery,
    'Your account',
    'Edit photos',
    photosSublabel
  );
  const showPrompts = settingsHit(
    settingsQuery,
    'Your account',
    'Fun questions',
    promptsRowSublabel
  );
  const showNeighborhood = settingsHit(
    settingsQuery,
    'Your account',
    'Neighborhood',
    neighborhoodSublabel
  );
  const showMoveIn = settingsHit(
    settingsQuery,
    'Your account',
    'Move-in date',
    moveInRowSublabel
  );
  const showSocials = settingsHit(
    settingsQuery,
    'Your account',
    'Social links',
    socialsRowSublabel
  );
  const showPinterest = settingsHit(
    settingsQuery,
    'Pinterest',
    'Pinterest board',
    'mood board',
    'meme board',
    'pins',
    pinterestRowSublabel
  );
  const showPinterestSpotlight = showPinterest && !hasPinterestBoard;
  const showPinterestRow = showPinterest && hasPinterestBoard;
  const showAccount =
    showEmail ||
    showVerify ||
    showPassword ||
    showProfile ||
    showPhotos ||
    showPrompts ||
    showNeighborhood ||
    showMoveIn ||
    showSocials ||
    showPinterestRow;
  const showDarkMode = settingsHit(
    settingsQuery,
    'How you use PadPal',
    'Dark mode',
    'light mode',
    'theme'
  );
  const showNotifications = settingsHit(
    settingsQuery,
    'How you use PadPal',
    'Notifications'
  );
  const showPrivacy = settingsHit(
    settingsQuery,
    'How you use PadPal',
    'Privacy & safety'
  );
  const showUsage = showDarkMode || showNotifications || showPrivacy;
  const showDelete = settingsHit(
    settingsQuery,
    'Account actions',
    'Delete account'
  );
  const showSignOut = settingsHit(settingsQuery, 'Sign out');
  const hasSettingsMatch =
    lifestyleRows.length > 0 ||
    showAccount ||
    showPinterestSpotlight ||
    showUsage ||
    showDelete ||
    showSignOut;

  return (
    <div
      className={[
        'pp-profile-settings',
        menuEntered ? 'is-menu-entered' : '',
        menuInstant ? 'is-menu-instant' : '',
        pushed ? 'is-pushed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="presentation"
    >
      <div
        ref={sheetRef}
        className="pp-profile-settings__sheet pp-profile-settings__sheet--menu"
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

        <div className="pp-profile-settings__stage">
          <div className="pp-profile-settings__pane pp-profile-settings__pane--menu">
          <div className="pp-profile-settings__scroll">
            <div className="pp-profile-settings__search">
              <ChatListSearch
                value={settingsQuery}
                onChange={(value) => {
                  setSettingsMotion(true);
                  setSettingsQuery(value);
                }}
                placeholder="Search"
                label="Search settings"
              />
            </div>
            <div
              className={
                settingsMotion
                  ? 'pp-profile-settings__results pp-profile-settings__results--in'
                  : 'pp-profile-settings__results'
              }
              key={settingsQuery.trim().toLowerCase()}
            >
            {showPinterestSpotlight ? (
              <button
                type="button"
                className="pp-profile-settings__pin-spotlight"
                onClick={() => openPanel('pinterest')}
              >
                <span className="pp-profile-settings__pin-kicker">New</span>
                <span className="pp-profile-settings__pin-title">Add a Pinterest board</span>
                <span className="pp-profile-settings__pin-copy">
                  A meme board, a roommate mood board, whatever feels like you.
                  The latest pins show up at the bottom of your card.
                </span>
                <span className="pp-profile-settings__pin-cta">Add a board</span>
              </button>
            ) : null}
            {lifestyleRows.length ? (
            <section className="pp-profile-settings__section">
              <h3 className="pp-profile-settings__section-title">Match preferences</h3>
              <p className="pp-profile-settings__section-note">
                These shape who you match with. Fill them in for a better fit.
              </p>
              <div className="pp-profile-settings__section-list">
                {lifestyleRows.map((field) => {
                  const current = lifestyleValueOf(user, field.id);
                  return (
                    <SettingsRow
                      key={field.id}
                      label={field.label}
                      sublabel={current || 'Not set'}
                      icon={LIFESTYLE_ICONS[field.id]}
                      alert={!current}
                      onClick={() => openPanel(field.id)}
                    />
                  );
                })}
              </div>
            </section>
            ) : null}

            {showAccount ? (
            <section className="pp-profile-settings__section">
              <h3 className="pp-profile-settings__section-title">Your account</h3>
              <div className="pp-profile-settings__section-list">
                {showEmail ? (
                <SettingsRow
                  label="Change email"
                  sublabel={emailSublabel}
                  icon={<EmailOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('email')}
                />
                ) : null}
                {showVerify ? (
                <SettingsRow
                  label="Complete your profile"
                  sublabel={verifySublabel}
                  icon={<VerifiedUserOutlinedIcon fontSize="small" />}
                  alert={identityIncomplete}
                  onClick={() => openPanel('verify')}
                />
                ) : null}
                {showPassword ? (
                <SettingsRow
                  label="Change password"
                  icon={<LockOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('password')}
                />
                ) : null}
                {showProfile ? (
                <SettingsRow
                  label="Edit bio & details"
                  icon={<PhotoCameraOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('profile')}
                />
                ) : null}
                {showPhotos ? (
                <SettingsRow
                  label="Edit photos"
                  sublabel={photosSublabel}
                  icon={<CollectionsOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('photos')}
                />
                ) : null}
                {showPrompts ? (
                <SettingsRow
                  label="Fun questions"
                  sublabel={promptsRowSublabel}
                  icon={<ChatBubbleOutlineRoundedIcon fontSize="small" />}
                  onClick={() => openPanel('prompts')}
                />
                ) : null}
                {showNeighborhood ? (
                <SettingsRow
                  label="Neighborhood"
                  sublabel={neighborhoodSublabel}
                  icon={<LocationOnOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('neighborhood')}
                />
                ) : null}
                {showMoveIn ? (
                <SettingsRow
                  label="Move-in date"
                  sublabel={moveInRowSublabel}
                  icon={<EventOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('moveIn')}
                />
                ) : null}
                {showPinterestRow ? (
                <SettingsRow
                  label="Pinterest board"
                  sublabel={pinterestRowSublabel}
                  icon={<PinterestIcon className="pp-profile-settings__pin-icon" />}
                  onClick={() => openPanel('pinterest')}
                />
                ) : null}
                {showSocials ? (
                <SettingsRow
                  label="Social links"
                  sublabel={socialsRowSublabel}
                  icon={<LinkOutlinedIcon fontSize="small" />}
                  disabled={user?.isVerified !== true}
                  onClick={() => openPanel('socials')}
                />
                ) : null}
              </div>
            </section>
            ) : null}

            {showUsage ? (
            <section className="pp-profile-settings__section">
              <h3 className="pp-profile-settings__section-title">
                How you use PadPal
              </h3>
              <div className="pp-profile-settings__section-list">
                {showDarkMode ? (
                <label className="pp-profile-settings__row pp-profile-settings__row--switch">
                  <span className="pp-profile-settings__row-leading">
                    <span className="pp-profile-settings__row-icon">
                      <DarkModeOutlinedIcon fontSize="small" />
                    </span>
                    <span className="pp-profile-settings__row-copy">
                      <span className="pp-profile-settings__row-label">Dark mode</span>
                    </span>
                  </span>
                  <Switch
                    checked={appearance === 'dark'}
                    onChange={(_, checked) => toggleAppearance(checked)}
                    color="primary"
                    inputProps={{ 'aria-label': 'Dark mode' }}
                  />
                </label>
                ) : null}
                {showDarkMode && appearanceError ? (
                  <p className="pp-profile-settings__row-error">{appearanceError}</p>
                ) : null}
                {showNotifications ? (
                <SettingsRow
                  label="Notifications"
                  icon={<NotificationsNoneOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('notifications')}
                />
                ) : null}
                {showPrivacy ? (
                <SettingsRow
                  label="Privacy & safety"
                  icon={<PrivacyTipOutlinedIcon fontSize="small" />}
                  onClick={() => openPanel('privacy')}
                />
                ) : null}
              </div>
            </section>
            ) : null}

            {showDelete ? (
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
            ) : null}

            {showSignOut ? (
            <div className="pp-profile-settings__signout">
              <SettingsRow
                label="Sign out"
                signOut
                showChevron={false}
                onClick={signOut}
              />
            </div>
            ) : null}

            {settingsQuery.trim() && !hasSettingsMatch ? (
              <p className="pp-profile-settings__empty" role="status">
                {`No settings for “${settingsQuery.trim()}”.`}
              </p>
            ) : null}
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
          </div>

          {panel !== 'menu' ? (
            <div
              ref={optionPaneRef}
              className="pp-profile-settings__pane pp-profile-settings__pane--option"
            >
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
            <SettingsPrimaryButton busy={busy}>Update email</SettingsPrimaryButton>
          </form>
        ) : null}

        {panel === 'verify' ? (
          <div className="pp-profile-settings__panel">
            <IdentityVerifyFlow
              verified={!identityIncomplete}
              onVerified={(patch) => {
                if (user) onUserUpdated?.({ ...user, ...patch });
              }}
            />
          </div>
        ) : null}

        {panel === 'profile' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitBio}>
            <p className="pp-profile-settings__hint">
              Update how you appear on your card.
            </p>
            <label className="pp-profile-settings__field">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="pp-profile-settings__field">
              <span>Username</span>
              <input
                type="text"
                value={username}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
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
            <SettingsPrimaryButton busy={busy}>Save profile</SettingsPrimaryButton>
          </form>
        ) : null}

        {panel === 'photos' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitPhotos}>
            <p className="pp-profile-settings__hint">
              Add, remove, or reorder up to {MAX_PROFILE_PHOTOS} photos —
              select several at once. The first photo is your chat profile
              picture and leads the feed carousel.
            </p>
            {photosLoading && !photos.length ? (
              <ul
                className="pp-profile-settings__photo-list"
                aria-busy="true"
                aria-label="Loading photos"
              >
                {Array.from({ length: Math.max(images.length, 1) }, (_, index) => (
                  <li key={index} className="pp-profile-settings__photo-row">
                    <Skeleton className="pp-profile-settings__photo-thumb" />
                    <Skeleton className="pp-profile-settings__photo-skeleton-label" />
                  </li>
                ))}
              </ul>
            ) : null}
            {!photosLoading && !photos.length && !uploadingPhoto ? (
              <p className="pp-profile-settings__hint">
                No photos yet — add one below.
              </p>
            ) : null}
            {photos.length ? (
            <ul className="pp-profile-settings__photo-list">
              {photos.map((photo, index) => (
                <li
                  key={String(photo._id || photo.image || index)}
                  className="pp-profile-settings__photo-row"
                >
                  <PhotoThumb
                    src={String(photo.image)}
                    alt={`Profile photo ${index + 1}`}
                  />
                  <div className="pp-profile-settings__photo-meta">
                    <span>
                      {index === 0 ? 'Primary photo' : `Photo ${index + 1}`}
                    </span>
                    <div className="pp-profile-settings__photo-actions">
                      <button
                        type="button"
                        aria-label="Move photo up"
                        disabled={busy || uploadingPhoto || index === 0}
                        onClick={() => movePhoto(index, -1)}
                      >
                        <ArrowUpwardRoundedIcon fontSize="inherit" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move photo down"
                        disabled={
                          busy ||
                          uploadingPhoto ||
                          index === photos.length - 1
                        }
                        onClick={() => movePhoto(index, 1)}
                      >
                        <ArrowDownwardRoundedIcon fontSize="inherit" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove photo"
                        disabled={busy || uploadingPhoto}
                        onClick={() => removePhoto(index)}
                      >
                        <DeleteOutlineRoundedIcon fontSize="inherit" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            ) : null}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*,.heic,.heif,image/heic,image/heif"
              multiple
              className="pp-profile-settings__photo-file-input"
              onChange={handleAddPhoto}
            />
            <button
              type="button"
              className="pp-profile-settings__add-photo"
              disabled={
                busy ||
                uploadingPhoto ||
                photosLoading ||
                photos.length >= MAX_PROFILE_PHOTOS
              }
              onClick={() => photoInputRef.current?.click()}
            >
              {uploadingPhoto ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <AddCircleOutlineRoundedIcon fontSize="small" />
              )}
              <span>
                {uploadingPhoto
                  ? 'Uploading…'
                  : photos.length >= MAX_PROFILE_PHOTOS
                    ? `Limit ${MAX_PROFILE_PHOTOS} photos`
                    : MAX_PROFILE_PHOTOS - photos.length > 1
                      ? 'Add photos'
                      : 'Add photo'}
              </span>
            </button>
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <SettingsPrimaryButton
              busy={busy}
              disabled={uploadingPhoto || photosLoading || !photos.length}
            >
              Save photos
            </SettingsPrimaryButton>
          </form>
        ) : null}

        {panel === 'prompts' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitPrompts}>
            <p className="pp-profile-settings__hint">
              Answer at least one prepicked funny question for your feed card —
              up to {MAX_PROMPT_ANSWERS}. Leave others blank to hide them.
            </p>
            {catalogLoading && !promptCatalog.length ? (
              <div
                className="pp-profile-settings__prompt-skeleton"
                role="status"
                aria-live="polite"
                aria-busy="true"
                aria-label="Loading fun questions"
              >
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className="pp-profile-settings__field pp-profile-settings__field--skeleton"
                  >
                    <Skeleton className="pp-profile-settings__prompt-skeleton-label" />
                    <Skeleton className="pp-profile-settings__prompt-skeleton-input" />
                  </div>
                ))}
              </div>
            ) : null}
            {promptCatalog.map((entry) => {
              const value = promptAnswers[entry.id] || '';
              const hasAnswer = Boolean(value.trim());
              const lockedOut =
                !hasAnswer &&
                countAnsweredPrompts(promptAnswers) >= MAX_PROMPT_ANSWERS;
              return (
                <label
                  key={entry.id}
                  className={`pp-profile-settings__field${
                    lockedOut ? ' pp-profile-settings__field--disabled' : ''
                  }`}
                >
                  <span>
                    {entry.emoji ? `${entry.emoji} ` : ''}
                    {entry.prompt}
                  </span>
                  <textarea
                    value={value}
                    rows={3}
                    maxLength={280}
                    placeholder={
                      lockedOut
                        ? `Limit ${MAX_PROMPT_ANSWERS} answers — clear one to edit`
                        : 'Your answer'
                    }
                    disabled={lockedOut}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      setPromptAnswers((prev) => {
                        const alreadyAnswered = Boolean(
                          String(prev[entry.id] || '').trim()
                        );
                        if (
                          !alreadyAnswered &&
                          nextValue.trim() &&
                          countAnsweredPrompts(prev) >= MAX_PROMPT_ANSWERS
                        ) {
                          return prev;
                        }
                        return {
                          ...prev,
                          [entry.id]: nextValue,
                        };
                      });
                    }}
                  />
                </label>
              );
            })}
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <SettingsPrimaryButton busy={busy} disabled={catalogLoading}>
              Save answers
            </SettingsPrimaryButton>
          </form>
        ) : null}

        {panel === 'neighborhood' ? (
          <form
            className="pp-profile-settings__panel"
            onSubmit={(event) => {
              event.preventDefault();
              if (!neighborhoodId) {
                setStatus({
                  type: 'error',
                  message: 'Choose a neighborhood in Los Angeles or New York.',
                });
                return;
              }
              void (async () => {
                setBusy(true);
                setStatus(null);
                try {
                  const data = await patchProfile(
                    { neighborhoodId },
                    'Could not save your neighborhood.'
                  );
                  const updatedUser = mergeUserUpdate(user, {
                    ...(data.user || {}),
                    neighborhoodId,
                  });
                  onUserUpdated?.(updatedUser);
                  setStatus({ type: 'success', message: 'Neighborhood updated.' });
                } catch (err) {
                  setStatus({
                    type: 'error',
                    message: apiErrorMessage(err, 'Could not save your neighborhood.'),
                  });
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <CityStep
              neighborhoodId={neighborhoodId}
              onChange={(neighborhood) => setNeighborhoodId(neighborhood?.id || '')}
            />
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <SettingsPrimaryButton busy={busy}>Save neighborhood</SettingsPrimaryButton>
          </form>
        ) : null}

        {panel === 'moveIn' ? (
          <form
            className="pp-profile-settings__panel"
            onSubmit={(event) => {
              event.preventDefault();
              if (!moveDate) {
                setStatus({
                  type: 'error',
                  message: 'Pick a move-in date.',
                });
                return;
              }
              // MoveInStep already surfaces the future-date alert inline.
              if (!isFutureMoveInDate(moveDate)) {
                setStatus(null);
                return;
              }
              const expectedMoveOut = localDateToUtcPayload(moveDate);
              const moveInFlexibilityMonths =
                normalizeFlexibilityMonths(moveFlexibility);
              void (async () => {
                setBusy(true);
                setStatus(null);
                try {
                  const data = await patchProfile(
                    {
                      expectedMoveOut,
                      moveInFlexibilityMonths,
                    },
                    'Could not save your move-in date.'
                  );
                  const updatedUser = mergeUserUpdate(user, {
                    ...(data.user || {}),
                    expectedMoveOut,
                    moveInFlexibilityMonths,
                  });
                  onUserUpdated?.(updatedUser);
                  setStatus({
                    type: 'success',
                    message: 'Move-in date updated.',
                  });
                } catch (err) {
                  setStatus({
                    type: 'error',
                    message: apiErrorMessage(
                      err,
                      'Could not save your move-in date.'
                    ),
                  });
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <MoveInStep
              compact
              value={moveDate}
              flexibilityMonths={moveFlexibility}
              onChange={(next) => {
                setStatus(null);
                setMoveDate(next);
              }}
              onFlexibilityChange={(months) => {
                setStatus(null);
                setMoveFlexibility(months);
              }}
            />
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <SettingsPrimaryButton busy={busy}>Save move-in date</SettingsPrimaryButton>
          </form>
        ) : null}

        {lifestyleField(panel) ? (
          <form
            className="pp-profile-settings__panel"
            onSubmit={(event) => {
              event.preventDefault();
              const field = lifestyleField(panel);
              if (!field) return;
              if (!field.options.some((option) => option === lifestyleValue)) {
                setStatus({
                  type: 'error',
                  message: 'Choose an option.',
                });
                return;
              }
              void (async () => {
                setBusy(true);
                setStatus(null);
                try {
                  const data = await patchProfile(
                    { [field.id]: lifestyleValue },
                    `Could not save your ${field.label.toLowerCase()} preference.`
                  );
                  const updatedUser = mergeUserUpdate(user, {
                    ...(data.user || {}),
                    [field.id]: lifestyleValue,
                  });
                  onUserUpdated?.(updatedUser);
                  setStatus({
                    type: 'success',
                    message: `${field.label} updated.`,
                  });
                } catch (err) {
                  setStatus({
                    type: 'error',
                    message: apiErrorMessage(
                      err,
                      `Could not save your ${field.label.toLowerCase()} preference.`
                    ),
                  });
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            <p className="pp-profile-settings__hint">{lifestyleField(panel)?.hint}</p>
            <div
              className="pp-profile-settings__choices"
              role="group"
              aria-label={lifestyleField(panel)?.label}
            >
              {lifestyleField(panel)?.options.map((option) => (
                <SelectionPill
                  key={option}
                  selected={lifestyleValue === option}
                  onClick={() => {
                    setStatus(null);
                    setLifestyleValue(option);
                  }}
                >
                  {option}
                </SelectionPill>
              ))}
            </div>
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <SettingsPrimaryButton busy={busy}>
              {`Save ${lifestyleField(panel)?.label.toLowerCase()}`}
            </SettingsPrimaryButton>
          </form>
        ) : null}

        {panel === 'socials' ? (
          <div className="pp-profile-settings__scroll">
            <div className="pp-profile-settings__panel">
            {user?.isVerified === true ? (
              <>
                <p className="pp-profile-settings__hint">
                  Add your Instagram, X, and TikTok handles. PadPal builds the
                  profile links automatically. A handle can only be linked to
                  one PadPal account.
                </p>
                <ul className="pp-profile-settings__social-list">
                  {SOCIAL_PROVIDERS.map((entry) => {
                    const connected = readConnection(user, entry.id);
                    const legacy = String(user?.[entry.id] || '').trim();
                    const draft = draftHandles[entry.id];
                    const canSave = handleStatus[entry.id] === 'available';
                    const busyRow = busy && savingProvider === entry.id;
                    return (
                      <li
                        key={entry.id}
                        className="pp-profile-settings__social-row pp-profile-settings__social-row--stack"
                      >
                        <div className="pp-profile-settings__social-copy">
                          <span className="pp-profile-settings__social-label">
                            {entry.label}
                          </span>
                          {connected ? (
                            <span className="pp-profile-settings__social-meta">
                              Linked @{connected.handle}
                            </span>
                          ) : legacy ? (
                            <span className="pp-profile-settings__social-meta">
                              Linked (save handle to confirm)
                            </span>
                          ) : (
                            <span className="pp-profile-settings__social-meta">
                              Not linked
                            </span>
                          )}
                        </div>
                        {connected ? (
                          <div className="pp-profile-settings__social-actions">
                            <button
                              type="button"
                              className="pp-profile-settings__social-action"
                              disabled={busy}
                              onClick={() => void disconnectSocial(entry.id)}
                            >
                              Disconnect
                            </button>
                          </div>
                        ) : (
                          <div className="pp-profile-settings__ig-verify">
                            <DebouncedHandleField
                              id={`social-${entry.id}`}
                              label={`${entry.label} handle`}
                              value={draft}
                              hint={entry.hint}
                              placeholder="yourhandle"
                              disabled={busy}
                              normalize={entry.normalize}
                              isValid={entry.isValid}
                              checkAvailable={(value) =>
                                checkSocialHandleAvailable(entry.id, value)
                              }
                              availableLabel="Ready to save"
                              takenLabel="Already linked on PadPal"
                              missingLabel="Could not find that account"
                              invalidLabel={entry.invalidLabel}
                              onChange={(value) =>
                                setDraftHandles((prev) => ({
                                  ...prev,
                                  [entry.id]: value,
                                }))
                              }
                              onStatusChange={(nextStatus) =>
                                setHandleStatus((prev) =>
                                  prev[entry.id] === nextStatus
                                    ? prev
                                    : { ...prev, [entry.id]: nextStatus }
                                )
                              }
                            />
                            <div className="pp-profile-settings__social-actions">
                              <button
                                type="button"
                                className="pp-profile-settings__social-action pp-profile-settings__social-action--primary"
                                disabled={busy || !canSave}
                                onClick={() => void saveSocialHandle(entry.id)}
                              >
                                {busyRow ? 'Saving…' : `Save ${entry.label}`}
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="pp-profile-settings__hint">
                Verify your identity first, then you can add Instagram, X, and
                TikTok handles here.
              </p>
            )}
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            </div>
          </div>
        ) : null}

        {panel === 'pinterest' ? (
          <form className="pp-profile-settings__panel" onSubmit={submitPinterest}>
            <p className="pp-profile-settings__hint">
              Paste a public board. We save the latest 10 pins on your card —
              not the whole board. A meme page works. A roommate mood board works.
            </p>
            <label className="pp-profile-settings__field">
              <span>Board link</span>
              <input
                type="text"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="https://www.pinterest.com/you/mood-board/"
                value={pinterestUrl}
                onChange={(event) => setPinterestUrl(event.target.value)}
              />
            </label>
            {savedPinterest ? (
              <div className="pp-profile-settings__pin-preview" aria-hidden>
                {savedPinterest.pins.slice(0, 4).map((pin) => (
                  <img key={pin.id} src={pin.imageUrl} alt="" />
                ))}
              </div>
            ) : null}
            {status ? (
              <p
                className={`pp-profile-settings__status pp-profile-settings__status--${status.type}`}
              >
                {status.message}
              </p>
            ) : null}
            <SettingsPrimaryButton busy={busy}>Save board</SettingsPrimaryButton>
            {hasPinterestBoard ? (
              <button
                type="button"
                className="pp-profile-settings__pin-remove"
                onClick={() => void clearPinterest()}
                disabled={busy}
              >
                Remove board
              </button>
            ) : null}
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
            <SettingsPrimaryButton busy={busy}>Update password</SettingsPrimaryButton>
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
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default ProfileSettingsSheet;
