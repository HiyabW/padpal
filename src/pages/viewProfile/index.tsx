import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import UserCard from '../feed/components/UserCard';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { ROUTES } from '../../navigation';
import { Skeleton, ViewProfileSkeleton } from '../../components/skeleton';
import { normalizeFeedImages } from '../../utils/feedImages';
import type { FeedImageEntry, FeedUser, FeedUsersMap } from '../../types/feed';
import ProfileSettingsSheet from './components/ProfileSettingsSheet';
import { isIosApp, useEdgeSwipeBack } from '../../components/nav/useEdgeSwipeBack';
import { chromeUsername, visibleProfileUser } from './profileVisibility';
import './styles.css';

/** Dev-only fixture for `/viewProfile?preview=1` visual QA (KAN-13). */
const PREVIEW_OWN: FeedUser = {
  email: 'me@padpal.local',
  _id: 'preview-own',
  username: 'alexmoves',
  name: 'Alex',
  age: '2000-06-15',
  gender: 'Woman',
  bio: 'Looking for a roommate who’s down to explore the city and keep things tidy.',
  cleanlinessPreferences: 'Very Important',
  smokerPreferences: "Don't care",
  guestPreferences: 'Very Often',
  petPreferences: 'No',
  hobbies: ['fashion', 'photography', 'cooking'],
  points: 1300,
};

const PREVIEW_OTHER: FeedUser = {
  email: 'other@padpal.local',
  _id: 'preview-other',
  username: 'jordanplants',
  name: 'Jordan',
  age: '1999-03-02',
  gender: 'Nonbinary',
  bio: 'Night owl, plant parent, and always down for a farmers market run.',
  cleanlinessPreferences: 'Somewhat Important',
  smokerPreferences: 'No',
  guestPreferences: 'Sometimes',
  petPreferences: 'Yes',
  hobbies: ['fashion', 'hiking', 'cooking'],
  newHere: true,
  points: 420,
  instagram: 'https://instagram.com/',
};

const PREVIEW_IMAGES = [
  { image: '/sign-in/bubbles/card-0.jpeg' },
  { image: '/sign-in/bubbles/card-1.jpeg' },
  { image: '/sign-in/bubbles/card-2.jpeg' },
];

const ViewProfile = () => {
  const navigate = useNavigate();
  const { user: authUser, loading: authLoading, isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<FeedUser | null>(null);
  const [images, setImages] = useState<FeedImageEntry[]>([]);
  const [users, setUsers] = useState<FeedUsersMap>({});
  const [loadError, setLoadError] = useState(false);
  const settingsFromUrl = searchParams.get('settings') === '1';
  const [settingsOpen, setSettingsOpen] = useState(settingsFromUrl);
  const [settingsEntrance, setSettingsEntrance] = useState<'slide' | 'immediate'>(
    settingsFromUrl ? 'immediate' : 'slide'
  );
  const [settingsPanel, setSettingsPanel] = useState<'menu' | 'profile'>('menu');
  const loadedProfileIdRef = useRef<string | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  const previewMode = searchParams.get('preview') === '1';
  // `?skeleton=1` pins the profile shimmer for layout QA (KAN-57).
  const forceSkeleton = searchParams.get('skeleton') === '1';
  const previewAsOther = searchParams.get('as') === 'other';
  const previewStarterBio = searchParams.get('starterBio') === '1';

  const idParam = searchParams.get('id');
  const profileId = previewMode
    ? previewAsOther
      ? String(PREVIEW_OTHER._id)
      : String(PREVIEW_OWN._id)
    : idParam && idParam !== 'undefined'
      ? idParam
      : authUser?.id
        ? String(authUser.id)
        : null;

  // Use URL/auth ids — not the fetched profile — so chrome doesn't flip from
  // "other" (back + Profile) → "own" after getUser resolves.
  const isOwnProfile = useMemo(() => {
    if (previewMode) return !previewAsOther;
    if (!authUser?.id || !profileId) return false;
    return String(profileId) === String(authUser.id);
  }, [authUser?.id, profileId, previewMode, previewAsOther]);

  // Drop stale cards on the same route when `?id=` changes (chat → peer).
  const visibleUser = visibleProfileUser(user, profileId);
  const username = chromeUsername({
    profileUser: visibleUser,
    authUser: authUser as FeedUser | null,
    isOwnProfile,
  });

  useEffect(() => {
    if (previewMode) {
      const fixture = previewAsOther
        ? PREVIEW_OTHER
        : previewStarterBio
          ? { ...PREVIEW_OWN, bioGenerated: true }
          : PREVIEW_OWN;
      loadedProfileIdRef.current = String(fixture._id);
      setUser(fixture);
      setUsers({ [fixture.email]: fixture });
      setImages(PREVIEW_IMAGES);
      setLoadError(false);
      return;
    }

    if (authLoading) return;

    if (!isAuthenticated || !profileId) {
      navigate('/', { replace: true });
      return;
    }

    let cancelled = false;
    setLoadError(false);
    // Keep the previous card while refetching the same profile to avoid a
    // skeleton flash; clear only when switching to a different id.
    const keepCurrent = loadedProfileIdRef.current === String(profileId);
    if (!keepCurrent) {
      loadedProfileIdRef.current = null;
      setUser(null);
      setImages([]);
    }

    apiFetch('/feed/getUser', {
      method: 'POST',
      body: JSON.stringify({ id: profileId }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        const fetchedUser = data?.user as FeedUser | undefined;
        if (!fetchedUser?.email) {
          setLoadError(true);
          return;
        }
        loadedProfileIdRef.current = String(fetchedUser._id || profileId);
        setUser(fetchedUser);
        setUsers({ [fetchedUser.email]: fetchedUser });
        setImages(normalizeFeedImages(data?.images, fetchedUser.email));
      })
      .catch((err) => {
        console.log(err);
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [
    profileId,
    authLoading,
    navigate,
    previewMode,
    previewAsOther,
    isAuthenticated,
    previewStarterBio,
  ]);

  useEffect(() => {
    if (searchParams.get('settings') === '1' && isOwnProfile) {
      setSettingsOpen(true);
    }
  }, [searchParams, isOwnProfile]);

  // Avoid flashing the "other profile" back+Profile header before auth/ownership
  // is known (that was the jumpy first paint on production).
  const concealProfile = settingsOpen && settingsEntrance === 'immediate';

  const chromeMode: 'pending' | 'own' | 'other' = previewMode
    ? previewAsOther
      ? 'other'
      : 'own'
    : authLoading || !authUser?.id
      ? 'pending'
      : isOwnProfile
        ? 'own'
        : 'other';

  // While the peer card is still loading, the title is a skeleton instead of
  // the word "Profile", then swaps to the real name.
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(ROUTES.FEED);
  };

  useEdgeSwipeBack({
    enabled: isIosApp && chromeMode === 'other' && !settingsOpen,
    onBack: goBack,
    getTarget: () => pageRef.current,
  });

  const peerTitle = username || visibleUser?.name || '';
  const showPeerTitleSkeleton =
    !loadError && (forceSkeleton || !visibleUser);

  return (
    <div
      ref={pageRef}
      className={`pp-view-profile${
        concealProfile ? ' pp-view-profile--settings-first' : ''
      }`}
    >
      <header className="pp-view-profile__chrome">
        {chromeMode === 'own' ? (
          <>
            <h1 className="pp-view-profile__username">
              {username || '\u00a0'}
            </h1>
            <button
              type="button"
              className="pp-view-profile__settings"
              aria-label="Open settings"
              onClick={() => {
                setSettingsEntrance('slide');
                setSettingsPanel('menu');
                setSettingsOpen(true);
              }}
            >
              <SettingsOutlinedIcon />
            </button>
          </>
        ) : chromeMode === 'other' ? (
          <>
            <button
              type="button"
              className="pp-view-profile__back"
              aria-label="Go back"
              onClick={goBack}
            >
              <ArrowBackIosNewRoundedIcon fontSize="small" />
            </button>
            <h1
              className="pp-view-profile__title"
              aria-busy={showPeerTitleSkeleton ? true : undefined}
              aria-label={showPeerTitleSkeleton ? 'Loading profile' : undefined}
            >
              {showPeerTitleSkeleton ? (
                <Skeleton className="pp-view-profile__title-skeleton" />
              ) : (
                peerTitle || 'Profile'
              )}
            </h1>
            <span className="pp-view-profile__chrome-spacer" aria-hidden />
          </>
        ) : (
          <>
            <h1 className="pp-view-profile__username">{'\u00a0'}</h1>
            <span className="pp-view-profile__chrome-spacer" aria-hidden />
          </>
        )}
      </header>

      {chromeMode === 'own' && visibleUser?.bioGenerated && !forceSkeleton ? (
        <div className="pp-view-profile__bio-nudge" role="note">
          <p className="pp-view-profile__bio-nudge-text">
            We wrote a starter bio for you. Make it sound like you.
          </p>
          <button
            type="button"
            className="pp-view-profile__bio-nudge-action"
            onClick={() => {
              setSettingsEntrance('slide');
              setSettingsPanel('profile');
              setSettingsOpen(true);
            }}
          >
            Edit bio
          </button>
        </div>
      ) : null}

      {visibleUser && !forceSkeleton ? (
        <div className="pp-view-profile__card">
          <UserCard
            user={visibleUser}
            users={users}
            setUsers={setUsers}
            images={images}
            feedOrViewProfile="view profile"
          />
        </div>
      ) : loadError && !forceSkeleton ? (
        <p className="pp-view-profile__status">Couldn’t load this profile.</p>
      ) : (
        <ViewProfileSkeleton />
      )}

      {isOwnProfile || (settingsFromUrl && chromeMode !== 'other') ? (
        <ProfileSettingsSheet
          open={settingsOpen}
          entrance={settingsEntrance}
          initialPanel={
            searchParams.get('panel') === 'socials' ? 'socials' : settingsPanel
          }
          onClose={() => setSettingsOpen(false)}
          user={visibleUser}
          images={images}
          onUserUpdated={(next) => {
            setUser(next);
            if (next.email) {
              setUsers({ [next.email]: next });
            }
          }}
          onImagesUpdated={setImages}
        />
      ) : null}
    </div>
  );
};

export default ViewProfile;
