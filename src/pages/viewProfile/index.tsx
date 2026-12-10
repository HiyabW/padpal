import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import UserCard from '../feed/components/UserCard';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { ViewProfileSkeleton } from '../../components/skeleton';
import { normalizeFeedImages } from '../../utils/feedImages';
import type { FeedImageEntry, FeedUser, FeedUsersMap } from '../../types/feed';
import './styles.css';

const ViewProfile = () => {
  const navigate = useNavigate();
  const { user: authUser, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const [user, setUser] = React.useState<FeedUser | null>(null);
  const [images, setImages] = React.useState<FeedImageEntry[]>([]);
  const [users, setUsers] = React.useState<FeedUsersMap>({});
  const [loadError, setLoadError] = React.useState(false);

  const idParam = searchParams.get('id');
  const profileId =
    idParam && idParam !== 'undefined' ? idParam : authUser?.id ? String(authUser.id) : null;

  useEffect(() => {
    if (authLoading) return;

    if (!profileId) {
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
      })
      .catch((err) => {
        console.log(err);
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [profileId, authLoading, navigate]);

  return (
    <div className="pp-view-profile">
      {user ? (
        <UserCard
          user={user}
          users={users}
          setUsers={setUsers}
          images={images}
          feedOrViewProfile="view profile"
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
