import React, { useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import UserCard from '../feed/components/UserCard';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { ROUTES } from '../../navigation';
import { ViewProfileSkeleton } from '../../components/skeleton';
import { normalizeFeedImages } from '../../utils/feedImages';
import type { FeedImageEntry, FeedUser, FeedUsersMap } from '../../types/feed';
import './styles.css';

/** Dev-only fixture for `/viewProfile?preview=1` visual QA (KAN-13). */
const PREVIEW_OWN: FeedUser = {
  email: 'me@padpal.local',
  _id: 'preview-own',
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
  const [user, setUser] = React.useState<FeedUser | null>(null);
  const [images, setImages] = React.useState<FeedImageEntry[]>([]);
  const [users, setUsers] = React.useState<FeedUsersMap>({});
  const [viewerHobbies, setViewerHobbies] = React.useState<string[]>([]);
  const [loadError, setLoadError] = React.useState(false);

  const previewMode =
    process.env.NODE_ENV === 'development' &&
    searchParams.get('preview') === '1';
  const previewAsOther = searchParams.get('as') === 'other';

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

  const isOwnProfile = useMemo(() => {
    if (previewMode) return !previewAsOther;
    if (!authUser?.id || !user?._id) return false;
    return String(user._id) === String(authUser.id);
  }, [authUser?.id, user?._id, previewMode, previewAsOther]);

  useEffect(() => {
    if (previewMode) {
      const fixture = previewAsOther ? PREVIEW_OTHER : PREVIEW_OWN;
      setUser(fixture);
      setUsers({ [fixture.email]: fixture });
      setImages(PREVIEW_IMAGES);
      setViewerHobbies(['fashion', 'photography', 'hiking']);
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
    setUser(null);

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
        setUser(fetchedUser);
        setUsers({ [fetchedUser.email]: fetchedUser });
        setImages(normalizeFeedImages(data?.images, fetchedUser.email));
        const hobbies = data?.user?.hobbies ?? data?.hobbies;
        // When viewing someone else, pull the viewer's hobbies for shared chips.
        if (String(fetchedUser._id) === String(authUser?.id) && Array.isArray(hobbies)) {
          setViewerHobbies(hobbies.filter((h: unknown) => typeof h === 'string'));
        }
      })
      .catch((err) => {
        console.log(err);
        if (!cancelled) setLoadError(true);
      });

    // Always load the signed-in user's hobbies for shared-interest chips.
    if (authUser?.id && String(profileId) !== String(authUser.id)) {
      apiFetch('/feed/getUser', {
        method: 'POST',
        body: JSON.stringify({}),
      })
        .then((r) => r.json())
        .then((data) => {
          if (cancelled) return;
          const hobbies = data?.user?.hobbies ?? data?.hobbies;
          if (Array.isArray(hobbies)) {
            setViewerHobbies(
              hobbies.filter((h: unknown) => typeof h === 'string')
            );
          }
        })
        .catch(() => {});
    }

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
    authUser?.id,
  ]);

  return (
    <div className="pp-view-profile">
      <header className="pp-view-profile__chrome">
        {isOwnProfile ? (
          <>
            <p className="pp-view-profile__brand pp-logo">PadPal</p>
            <button
              type="button"
              className="pp-view-profile__edit"
              onClick={() => navigate(ROUTES.EDIT_PROFILE)}
            >
              Edit Profile
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="pp-view-profile__back"
              aria-label="Go back"
              onClick={() => {
                if (window.history.length > 1) navigate(-1);
                else navigate(ROUTES.FEED);
              }}
            >
              <ArrowBackIosNewRoundedIcon fontSize="small" />
            </button>
            <h1 className="pp-view-profile__title">
              {user?.name ?? 'Profile'}
            </h1>
            <span className="pp-view-profile__chrome-spacer" aria-hidden />
          </>
        )}
      </header>

      {user ? (
        <UserCard
          user={user}
          users={users}
          setUsers={setUsers}
          images={images}
          feedOrViewProfile="view profile"
          viewerHobbies={viewerHobbies}
        />
      ) : loadError ? (
        <p className="pp-view-profile__status">Couldn’t load this profile.</p>
      ) : (
        <ViewProfileSkeleton />
      )}
    </div>
  );
};

export default ViewProfile;
